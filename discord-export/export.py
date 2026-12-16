#!/usr/bin/env python3
"""
Discord server exporter.

Logs in as a bot, walks every channel and thread the bot can see in one
server, and writes the full message history (plus attachments, avatars,
custom emoji and server metadata) to a folder with an offline HTML viewer.

    python export.py                    # list the servers the bot is in
    python export.py --guild 123456789  # export one server

Run it again later and it picks up where it left off (new messages only).
See README.md for setup.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import logging
import os
import re
import shutil
import sys
import time
import traceback
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

try:
    import aiohttp
    import discord
except ImportError:
    sys.exit("discord.py is not installed. Run:  pip install -r requirements.txt")

HERE = Path(__file__).resolve().parent
VIEWER = HERE / "viewer" / "index.html"
FORMAT_VERSION = 1
CHECKPOINT_EVERY = 20_000  # write a channel's file every N new messages
CUSTOM_EMOJI = re.compile(r"<(a?):(\w+):(\d+)>")
UNSAFE = re.compile(r"[^A-Za-z0-9._-]+")


# --------------------------------------------------------------------------- helpers

def load_token() -> str:
    token = os.environ.get("DISCORD_TOKEN", "").strip()
    env = HERE / ".env"
    if not token and env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            key, sep, value = line.strip().partition("=")
            if sep and key.strip() == "DISCORD_TOKEN":
                token = value.strip().strip('"').strip("'")
    if not token:
        sys.exit("No bot token found. Put DISCORD_TOKEN=... in a .env file next to export.py (see README.md).")
    return token


def safe_name(name: str, limit: int = 80) -> str:
    stem, dot, ext = name.rpartition(".")
    if not dot:
        stem, ext = name, ""
    stem = UNSAFE.sub("_", stem).strip("._") or "file"
    ext = UNSAFE.sub("", ext)[:10]
    stem = stem[: max(8, limit - len(ext) - 1)]
    return f"{stem}.{ext}" if ext else stem


def iso(dt: datetime | None) -> str | None:
    return dt.astimezone(timezone.utc).isoformat() if dt else None


def write_data(base: Path, payload: dict, callback: str) -> None:
    """Write payload as base.json (for scripts) and base.js (for the offline viewer)."""
    base.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    for suffix, body in ((".json", text), (".js", f"{callback}({text});\n")):
        tmp = base.with_name(base.name + suffix + ".tmp")
        tmp.write_text(body, encoding="utf-8")
        tmp.replace(base.with_name(base.name + suffix))


def read_json(path: Path) -> dict | None:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def say(msg: str) -> None:
    print(msg, flush=True)


# --------------------------------------------------------------------------- exporter

class Exporter:
    def __init__(self, client: discord.Client, guild: discord.Guild, out: Path, args: argparse.Namespace):
        self.client = client
        self.guild = guild
        self.out = out
        self.args = args
        self.media = not args.no_media
        self.max_bytes = int(args.max_file_mb * 1024 * 1024) if args.max_file_mb else None
        self.users: dict[str, dict] = {}
        self.emoji_files: dict[str, str] = {}
        self.sem = asyncio.Semaphore(args.concurrency)
        self.pending: set[asyncio.Task] = set()
        self.session: aiohttp.ClientSession | None = None
        self.stats = Counter()
        self.channels: list[dict] = []
        self.threads: list[dict] = []
        self.started = time.monotonic()

    # ---------------------------------------------------------------- downloads

    def queue(self, url: str, rel: str, on_fail=None) -> str:
        """Schedule url to be saved at out/rel. Returns rel immediately."""
        if not self.media or not url:
            return None
        dest = self.out / rel
        if dest.exists() and dest.stat().st_size > 0:
            return rel
        task = asyncio.create_task(self._download(url, dest, on_fail))
        self.pending.add(task)
        task.add_done_callback(self.pending.discard)
        return rel

    async def _download(self, url: str, dest: Path, on_fail) -> None:
        async with self.sem:
            dest.parent.mkdir(parents=True, exist_ok=True)
            tmp = dest.with_name(dest.name + ".part")
            for attempt in range(4):
                try:
                    async with self.session.get(url) as r:
                        if r.status in (403, 404, 410):
                            break
                        if r.status == 429:
                            await asyncio.sleep(float(r.headers.get("Retry-After", 5)))
                            continue
                        r.raise_for_status()
                        with tmp.open("wb") as f:
                            async for chunk in r.content.iter_chunked(1 << 16):
                                f.write(chunk)
                                self.stats["bytes"] += len(chunk)
                    tmp.replace(dest)
                    self.stats["files"] += 1
                    return
                except (aiohttp.ClientError, asyncio.TimeoutError, OSError):
                    await asyncio.sleep(2 * (attempt + 1))
            tmp.unlink(missing_ok=True)
            self.stats["failed_downloads"] += 1
            if on_fail:
                on_fail()

    async def drain(self) -> None:
        while self.pending:
            await asyncio.gather(*list(self.pending), return_exceptions=True)

    # ---------------------------------------------------------------- serializers

    def user(self, u: discord.abc.User) -> str:
        uid = str(u.id)
        is_member = isinstance(u, discord.Member)
        known = self.users.get(uid)
        if known and (known.get("member") or not is_member) and known.get("_fresh"):
            return uid
        entry = {
            "name": u.name,
            "global_name": getattr(u, "global_name", None),
            "display": u.display_name,
            "bot": u.bot,
            "member": is_member,
            "_fresh": True,
        }
        if is_member:
            entry["nick"] = u.nick
            entry["color"] = str(u.color) if u.color.value else None
            entry["roles"] = [str(r.id) for r in u.roles if not r.is_default()]
            entry["joined"] = iso(u.joined_at)
        avatar = u.display_avatar
        entry["avatar"] = self.queue(
            avatar.replace(size=128, format="png").url, f"assets/avatars/{uid}_{avatar.key}.png"
        ) if self.media else None
        entry["avatar_url"] = avatar.url
        if known and not is_member:  # keep membership info gathered earlier
            for k in ("nick", "color", "roles", "joined", "member"):
                if k in known:
                    entry[k] = known[k]
        self.users[uid] = entry
        return uid

    def emoji(self, emoji_id, animated: bool, name: str | None = None) -> str | None:
        if not emoji_id:
            return None
        key = str(emoji_id)
        if key not in self.emoji_files:
            ext = "gif" if animated else "png"
            self.emoji_files[key] = self.queue(
                f"https://cdn.discordapp.com/emojis/{key}.{ext}", f"assets/emojis/{key}.{ext}"
            )
        return key

    def scan_text(self, text: str) -> None:
        for animated, name, eid in CUSTOM_EMOJI.findall(text or ""):
            self.emoji(eid, bool(animated), name)

    def attachment(self, a: discord.Attachment, channel_id: str, message_id: int) -> dict:
        d = {
            "id": str(a.id),
            "name": a.filename,
            "size": a.size,
            "type": a.content_type,
            "url": a.url,
        }
        if a.width:
            d["w"], d["h"] = a.width, a.height
        if a.is_spoiler():
            d["spoiler"] = True
        if a.description:
            d["alt"] = a.description
        if getattr(a, "duration", None):
            d["duration"] = a.duration
        if self.max_bytes and a.size > self.max_bytes:
            d["skipped"] = "too large"
            return d
        rel = f"assets/attachments/{channel_id}/{message_id}_{a.id}_{safe_name(a.filename)}"
        d["file"] = self.queue(a.url, rel, on_fail=lambda: d.pop("file", None))
        if d["file"] is None:
            d.pop("file")
        else:
            self.stats["attachments"] += 1
        return d

    def reaction(self, r: discord.Reaction) -> dict:
        e = r.emoji
        if isinstance(e, str):
            return {"emoji": e, "count": r.count}
        return {
            "emoji": e.name,
            "id": self.emoji(e.id, getattr(e, "animated", False), e.name),
            "count": r.count,
        }

    def sticker(self, s) -> dict:
        d = {"id": str(s.id), "name": s.name, "format": str(s.format)}
        fmt = getattr(s.format, "name", "")
        if fmt in ("png", "apng", "gif"):
            ext = "gif" if fmt == "gif" else "png"
            d["file"] = self.queue(s.url, f"assets/stickers/{s.id}.{ext}")
        return d

    def message(self, m: discord.Message, channel_id: str) -> dict:
        d: dict = {"id": str(m.id), "ts": iso(m.created_at), "author": self.user(m.author)}
        if m.type not in (discord.MessageType.default, discord.MessageType.reply):
            d["type"] = m.type.name
            try:
                d["system"] = m.system_content
            except Exception:
                pass
        if m.content:
            d["content"] = m.content
            self.scan_text(m.content)
        if m.edited_at:
            d["edited"] = iso(m.edited_at)
        if m.pinned:
            d["pinned"] = True
        if m.webhook_id:
            d["webhook"] = True
        if m.flags.has_thread:
            d["thread"] = str(m.id)  # a thread started from a message shares its id

        ref = m.reference
        snapshots = getattr(m, "message_snapshots", None) or []
        if snapshots:
            d["forwarded"] = [self.snapshot(s, channel_id, m.id) for s in snapshots]
        elif ref and ref.message_id:
            d["reply"] = {"id": str(ref.message_id), "channel": str(ref.channel_id) if ref.channel_id else None}

        # Slash-command usage. Message.interaction is deprecated (and warns on every read) but it's the
        # only place Discord still puts the command name, so read the stored value directly.
        interaction = getattr(m, "_interaction", None)
        meta = getattr(m, "interaction_metadata", None)
        if interaction is not None or meta is not None:
            try:
                who = (interaction or meta).user
                d["command"] = {"name": getattr(interaction, "name", None) or "command", "user": self.user(who)}
            except Exception:
                pass
        if m.attachments:
            d["attachments"] = [self.attachment(a, channel_id, m.id) for a in m.attachments]
        if m.embeds:
            d["embeds"] = [e.to_dict() for e in m.embeds]
            for e in m.embeds:
                self.scan_text(e.description or "")
        if m.reactions:
            d["reactions"] = [self.reaction(r) for r in m.reactions]
        if m.stickers:
            d["stickers"] = [self.sticker(s) for s in m.stickers]
        if m.mentions:
            d["mentions"] = [self.user(u) for u in m.mentions]
        poll = getattr(m, "poll", None)
        if poll is not None:
            try:
                d["poll"] = {
                    "question": poll.question,
                    "multiple": poll.multiple,
                    "expires": iso(poll.expires_at),
                    "total": poll.total_votes,
                    "answers": [{"text": a.text, "emoji": str(a.emoji) if a.emoji else None,
                                 "votes": a.vote_count} for a in poll.answers],
                }
            except Exception:
                pass
        return d

    def snapshot(self, s, channel_id: str, message_id: int) -> dict:
        d = {"ts": iso(s.created_at)}
        if s.content:
            d["content"] = s.content
            self.scan_text(s.content)
        if s.attachments:
            d["attachments"] = [self.attachment(a, channel_id, message_id) for a in s.attachments]
        if s.embeds:
            d["embeds"] = [e.to_dict() for e in s.embeds]
        return d

    def channel_meta(self, ch) -> dict:
        d = {"id": str(ch.id), "name": ch.name, "type": str(ch.type), "position": getattr(ch, "position", 0) or 0}
        if getattr(ch, "category_id", None):
            d["category"] = str(ch.category_id)
        if getattr(ch, "topic", None):
            d["topic"] = ch.topic
            self.scan_text(ch.topic)
        if getattr(ch, "nsfw", False):
            d["nsfw"] = True
        if isinstance(ch, discord.ForumChannel):
            d["forum"] = True
            d["tags"] = [{"id": str(t.id), "name": t.name, "emoji": str(t.emoji) if t.emoji else None}
                         for t in ch.available_tags]
        if isinstance(ch, discord.Thread):
            d["parent"] = str(ch.parent_id)
            d["archived"] = ch.archived
            d["locked"] = ch.locked
            d["owner"] = str(ch.owner_id)
            d["created"] = iso(ch.created_at) or iso(discord.utils.snowflake_time(ch.id))
            try:
                tags = [t.name for t in ch.applied_tags]
                if tags:
                    d["tags"] = tags
            except Exception:
                pass
        return d

    # ---------------------------------------------------------------- export

    def can_read(self, ch) -> bool:
        p = ch.permissions_for(self.guild.me)
        return p.view_channel and p.read_message_history

    async def export_history(self, ch, meta: dict) -> None:
        cid = meta["id"]
        base = self.out / "data" / "channels" / cid
        if not self.can_read(ch):
            meta["error"] = "The bot can't see this channel (missing View Channel / Read Message History)."
            self.stats["inaccessible"] += 1
            say(f"  - skipped #{ch.name}: no access")
            return

        existing: list[dict] = []
        if not self.args.fresh:
            old = read_json(base.with_suffix(".json"))
            if old and old.get("version") == FORMAT_VERSION:
                existing = old.get("messages", [])
        after = discord.Object(int(existing[-1]["id"])) if existing else None
        new: list[dict] = []

        def save(final: bool) -> None:
            msgs = existing + new
            meta["count"] = len(msgs)
            if msgs:
                meta["first"], meta["last"] = msgs[0]["ts"], msgs[-1]["ts"]
            if final:
                meta["authors"] = dict(Counter(x["author"] for x in msgs))
                meta["months"] = dict(Counter(x["ts"][:7] for x in msgs))
            write_data(base, {"version": FORMAT_VERSION, "channel": meta, "messages": msgs}, "__channel")

        label = f"#{ch.name}" if not isinstance(ch, discord.Thread) else f"  thread '{ch.name}'"
        try:
            async for m in ch.history(limit=None, after=after, oldest_first=True):
                new.append(self.message(m, cid))
                n = len(new)
                if n % 1000 == 0:
                    say(f"    {label}: {n:,} new messages so far...")
                if len(self.pending) >= self.args.concurrency * 25:
                    await self.drain()
                if n % CHECKPOINT_EVERY == 0:
                    await self.drain()
                    save(final=False)
        except discord.Forbidden:
            meta["error"] = "Discord refused access to this channel's history."
            self.stats["inaccessible"] += 1
        except discord.HTTPException as e:
            meta["error"] = f"Stopped early: {e}"
            say(f"  ! {label}: {e} (kept {len(new)} new messages; re-run to continue)")
        await self.drain()
        save(final=True)
        self.stats["messages"] += len(new)
        total = len(existing) + len(new)
        resumed = f" ({len(new):,} new)" if existing else ""
        say(f"  {label}: {total:,} messages{resumed}")

    async def threads_of(self, ch, active: list[discord.Thread]) -> list[discord.Thread]:
        found = {t.id: t for t in active if t.parent_id == ch.id}
        modes = [{}]
        if isinstance(ch, discord.TextChannel):
            modes.append({"private": True})
        for kw in modes:
            try:
                async for t in ch.archived_threads(limit=None, **kw):
                    found[t.id] = t
            except discord.Forbidden:
                if kw:
                    self.stats["private_threads_hidden"] += 1
            except discord.HTTPException as e:
                say(f"  ! could not list archived threads in #{ch.name}: {e}")
        return sorted(found.values(), key=lambda t: t.id)

    def guild_meta(self) -> dict:
        g = self.guild
        icon = None
        if g.icon and self.media:
            icon = self.queue(g.icon.replace(size=256, format="png").url, "assets/guild/icon.png")
        for e in g.emojis:
            self.emoji(e.id, e.animated, e.name)
        members_cached = bool(self.client.intents.members and g.chunked)
        users = {k: {kk: vv for kk, vv in v.items() if kk != "_fresh"} for k, v in self.users.items()}
        return {
            "version": FORMAT_VERSION,
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "exporter_stats": dict(self.stats),
            "guild": {
                "id": str(g.id),
                "name": g.name,
                "description": g.description,
                "icon": icon,
                "created": iso(g.created_at),
                "owner": str(g.owner_id) if g.owner_id else None,
                "member_count": g.member_count,
                "members_listed": members_cached,
            },
            "roles": [
                {"id": str(r.id), "name": r.name, "color": str(r.color) if r.color.value else None,
                 "position": r.position, "hoist": r.hoist, "members": len(r.members) if members_cached else None}
                for r in sorted(g.roles, key=lambda r: -r.position) if not r.is_default()
            ],
            "emojis": [{"id": str(e.id), "name": e.name, "animated": e.animated} for e in g.emojis],
            "emoji_files": {k: v for k, v in self.emoji_files.items() if v},
            "categories": [
                {"id": str(c.id), "name": c.name, "position": c.position} for c in g.categories
            ],
            "channels": self.channels,
            "threads": self.threads,
            "users": users,
        }

    def save_guild(self) -> None:
        write_data(self.out / "data" / "guild", self.guild_meta(), "__guild")

    async def run(self) -> None:
        g = self.guild
        self.out.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(VIEWER, self.out / "index.html")

        # Carry users from an earlier run so resumed exports still have names for old messages.
        old = read_json(self.out / "data" / "guild.json")
        if old and not self.args.fresh:
            self.users.update(old.get("users", {}))
            self.emoji_files.update(old.get("emoji_files", {}))

        timeout = aiohttp.ClientTimeout(total=None, sock_connect=30, sock_read=120)
        async with aiohttp.ClientSession(timeout=timeout, trust_env=True) as self.session:
            if self.client.intents.members and g.chunked:
                for member in g.members:
                    self.user(member)

            try:
                active = await g.active_threads()
            except discord.HTTPException:
                active = []

            wanted = set(self.args.channels or [])
            readable_types = (discord.TextChannel, discord.VoiceChannel, discord.StageChannel)
            for category, chans in g.by_category():
                for ch in chans:
                    meta = self.channel_meta(ch)
                    self.channels.append(meta)
                    if wanted and ch.id not in wanted:
                        meta["error"] = "Not selected for this export."
                        continue
                    if isinstance(ch, readable_types):
                        await self.export_history(ch, meta)
                    elif not isinstance(ch, discord.ForumChannel):
                        continue  # nothing else carries messages
                    if isinstance(ch, (discord.TextChannel, discord.ForumChannel)) and self.can_read(ch):
                        threads = await self.threads_of(ch, active)
                        if threads:
                            say(f"  #{ch.name}: {len(threads)} thread(s)")
                        for t in threads:
                            tmeta = self.channel_meta(t)
                            self.threads.append(tmeta)
                            await self.export_history(t, tmeta)
                    self.save_guild()
            await self.drain()
            self.save_guild()

        mins = (time.monotonic() - self.started) / 60
        s = self.stats
        say("")
        say(f"Done in {mins:.1f} min: {s['messages']:,} new messages, {s['files']:,} files "
            f"({s['bytes'] / 1e6:,.1f} MB) downloaded.")
        if s["failed_downloads"]:
            say(f"  {s['failed_downloads']} downloads failed; the viewer falls back to Discord's link for those.")
        if s["inaccessible"]:
            say(f"  {s['inaccessible']} channel(s) were hidden from the bot. See README → 'Hidden channels'.")
        if s["private_threads_hidden"]:
            say("  Archived private threads were skipped (the bot needs Manage Threads to list them).")
        say(f"Open {self.out / 'index.html'} in a browser.")


# --------------------------------------------------------------------------- entry point

def print_invites(client: discord.Client) -> None:
    app = client.user.id
    full = discord.utils.oauth_url(app, permissions=discord.Permissions(administrator=True))
    lean = discord.utils.oauth_url(app, permissions=discord.Permissions(
        view_channel=True, read_message_history=True, manage_threads=True))
    say("\nInvite the bot with one of these links (open in a browser, pick your server):")
    say(f"  Sees every channel (Administrator):        {full}")
    say(f"  Read-only (hidden channels need its role): {lean}\n")


def pick_guild(client: discord.Client, wanted: int | None) -> discord.Guild | None:
    guilds = sorted(client.guilds, key=lambda g: g.name.lower())
    if wanted:
        g = client.get_guild(wanted)
        if not g:
            say(f"The bot isn't in a server with ID {wanted}.")
        return g
    if len(guilds) == 1:
        return guilds[0]
    if not guilds:
        say("The bot isn't in any servers yet.")
        print_invites(client)
    else:
        say("The bot is in several servers. Re-run with --guild <ID>:\n")
        for g in guilds:
            say(f"  {g.id}  {g.name}  ({g.member_count} members)")
    return None


async def main_async(client: discord.Client, args) -> int:
    guild = pick_guild(client, args.guild)
    if not guild:
        return 2
    if client.intents.members:
        say("Fetching member list...")
        try:
            await guild.chunk()
        except Exception as e:  # members are nice-to-have
            say(f"  could not fetch members: {e}")
    out = Path(args.out) if args.out else HERE / "exports" / f"{safe_name(guild.name, 40)}-{guild.id}"
    say(f"Exporting '{guild.name}' to {out}")
    await Exporter(client, guild, out, args).run()
    return 0


def main() -> None:
    ap = argparse.ArgumentParser(description="Export a Discord server's history to an offline, browsable folder.")
    ap.add_argument("--guild", type=int, help="server ID (optional if the bot is only in one server)")
    ap.add_argument("--out", help="output folder (default: exports/<server>-<id>)")
    ap.add_argument("--channels", type=lambda s: [int(x) for x in s.split(",") if x.strip()],
                    help="comma-separated channel IDs to export (threads under them are included)")
    ap.add_argument("--fresh", action="store_true",
                    help="ignore the previous export and re-download everything (picks up edits/deletions)")
    ap.add_argument("--no-media", action="store_true", help="don't download attachments, avatars or emoji")
    ap.add_argument("--max-file-mb", type=float, default=0, help="skip attachments larger than this (0 = no limit)")
    ap.add_argument("--no-members", action="store_true",
                    help="don't request the member list (use if you can't enable the Server Members intent)")
    ap.add_argument("--concurrency", type=int, default=8, help="parallel file downloads (default 8)")
    ap.add_argument("--list", action="store_true", help="list the servers the bot is in and print its invite links")
    args = ap.parse_args()

    token = load_token()
    intents = discord.Intents.default()
    intents.message_content = True
    intents.members = not args.no_members
    client = discord.Client(intents=intents, chunk_guilds_at_startup=False)
    state = {"code": 1, "started": False}

    @client.event
    async def on_ready():
        if state["started"]:
            return
        state["started"] = True
        try:
            if args.list:
                for g in sorted(client.guilds, key=lambda g: g.name.lower()):
                    say(f"  {g.id}  {g.name}  ({g.member_count} members)")
                print_invites(client)
                state["code"] = 0
            else:
                state["code"] = await main_async(client, args)
        except Exception:
            traceback.print_exc()
        finally:
            await client.close()

    try:
        client.run(token, log_level=logging.WARNING)
    except discord.LoginFailure:
        sys.exit("Discord rejected the token. Reset it in the Developer Portal (Bot → Reset Token) and update .env.")
    except discord.PrivilegedIntentsRequired:
        sys.exit("Discord refused the privileged intents. In the Developer Portal → your app → Bot, turn on\n"
                 "'Message Content Intent' and 'Server Members Intent', then save. (Or run with --no-members.)")
    except KeyboardInterrupt:
        sys.exit("Stopped. Run the same command again to resume.")
    sys.exit(state["code"])


if __name__ == "__main__":
    main()
