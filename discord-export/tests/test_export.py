"""
End-to-end test without a real Discord account.

Builds a fake server inside discord.py's own state (real Guild, channel, thread
and Message objects), swaps the HTTP layer for an in-memory fake that behaves
like Discord's REST API (newest-first pages of 100, archived-thread paging),
and serves every file download from a local web server. Then runs the exporter
twice to check resume.

    python -m pytest tests/        or        python tests/test_export.py
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

import discord
from aiohttp import web

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import export  # noqa: E402

EPOCH = 1420070400000
_inc = 0


def sf(dt: datetime) -> int:
    global _inc
    _inc = (_inc + 1) % 4096
    return ((int(dt.timestamp() * 1000) - EPOCH) << 22) | _inc


GUILD, BOT, OWNER = 900000000000000001, 900000000000000002, 900000000000000003
ALICE, BOB, GONE = 900000000000000004, 900000000000000005, 900000000000000006
EXPORT_ROLE, MOD_ROLE = 900000000000000010, 900000000000000011
CAT, GENERAL, ART, SECRET, VOICE, FORUM = (900000000000000020 + i for i in range(6))
START = datetime(2024, 1, 5, 18, 0, tzinfo=timezone.utc)


def user(uid, name, gname=None, bot=False):
    return {"id": str(uid), "username": name, "discriminator": "0", "global_name": gname,
            "avatar": "a" * 32 if uid != GONE else None, "bot": bot}


USERS = {BOT: user(BOT, "exporter", bot=True), OWNER: user(OWNER, "owner", "The Owner"),
         ALICE: user(ALICE, "alice", "Alice"), BOB: user(BOB, "bob", "Bob"), GONE: user(GONE, "ghost", "Left Server")}


def member(uid, roles=(), nick=None):
    return {"user": USERS[uid], "roles": [str(r) for r in roles], "nick": nick,
            "joined_at": "2023-06-01T00:00:00+00:00", "deaf": False, "mute": False, "flags": 0}


def guild_payload():
    view_read = 1024 | 65536
    return {
        "id": str(GUILD), "name": "Test Server", "icon": "b" * 32, "owner_id": str(OWNER),
        "description": "A fake server", "member_count": 4, "features": [], "emojis": [
            {"id": "900000000000000050", "name": "party", "animated": False, "roles": [], "require_colons": True,
             "managed": False, "available": True}],
        "stickers": [], "verification_level": 0, "default_message_notifications": 0, "explicit_content_filter": 0,
        "mfa_level": 0, "premium_tier": 0, "nsfw_level": 0, "preferred_locale": "en-US",
        "roles": [
            {"id": str(GUILD), "name": "@everyone", "permissions": str(1024 | 65536 | 2048), "position": 0,
             "color": 0, "hoist": False, "managed": False, "mentionable": False},
            {"id": str(EXPORT_ROLE), "name": "Exporter", "permissions": str(view_read), "position": 1,
             "color": 0, "hoist": False, "managed": True, "mentionable": False},
            {"id": str(MOD_ROLE), "name": "Mods", "permissions": "0", "position": 2,
             "color": 0xE67E22, "colors": {"primary_color": 0xE67E22}, "hoist": True, "managed": False, "mentionable": True},
        ],
        "members": [member(BOT, [EXPORT_ROLE]), member(OWNER), member(ALICE, [MOD_ROLE], "Al"), member(BOB)],
        "channels": [
            {"id": str(CAT), "type": 4, "name": "Main", "position": 0, "permission_overwrites": []},
            {"id": str(GENERAL), "type": 0, "name": "general", "position": 0, "parent_id": str(CAT),
             "topic": "Say hi <:party:900000000000000050>", "permission_overwrites": [], "nsfw": False},
            {"id": str(ART), "type": 0, "name": "art", "position": 1, "parent_id": str(CAT),
             "permission_overwrites": []},
            {"id": str(SECRET), "type": 0, "name": "secret", "position": 2, "parent_id": str(CAT),
             "permission_overwrites": [{"id": str(GUILD), "type": 0, "allow": "0", "deny": "1024"}]},
            {"id": str(VOICE), "type": 2, "name": "Hangout", "position": 3, "parent_id": str(CAT),
             "permission_overwrites": [], "bitrate": 64000, "user_limit": 0},
            {"id": str(FORUM), "type": 15, "name": "ideas", "position": 4, "permission_overwrites": [],
             "available_tags": [{"id": "900000000000000060", "name": "bug", "moderated": False,
                                 "emoji_id": None, "emoji_name": "🐛"}]},
        ],
        "threads": [], "voice_states": [], "presences": [],
    }


def msg(cid, author, when, content="", **extra):
    d = {"id": str(sf(when)), "channel_id": str(cid), "guild_id": str(GUILD), "author": USERS[author],
         "content": content, "timestamp": when.isoformat(), "edited_timestamp": None, "tts": False,
         "mention_everyone": False, "mentions": [], "mention_roles": [], "attachments": [], "embeds": [],
         "pinned": False, "type": 0, "flags": 0}
    d.update(extra)
    return d


def thread(tid, parent, name, owner, archived, type_=11, tags=()):
    return {"id": str(tid), "guild_id": str(GUILD), "parent_id": str(parent), "owner_id": str(owner),
            "name": name, "type": type_, "message_count": 2, "member_count": 2, "rate_limit_per_user": 0,
            "applied_tags": list(tags),
            "thread_metadata": {"archived": archived, "auto_archive_duration": 1440, "locked": False,
                                "archive_timestamp": START.isoformat(), "create_timestamp": START.isoformat()}}


def build_world():
    """Returns ({channel_id: [message payloads oldest-first]}, active threads, archived {cid: {public, private}})."""
    t = START
    step = lambda m=3: t + timedelta(minutes=m)  # noqa: E731
    hist: dict[int, list] = {GENERAL: [], ART: [], VOICE: [], SECRET: []}
    g = hist[GENERAL]
    # 250 filler messages so the exporter has to page (100 per request)
    for i in range(250):
        t = t + timedelta(minutes=37 * (1 + i % 5), days=(i % 40 == 0) * 9)
        who = [ALICE, BOB, OWNER][i % 3]
        g.append(msg(GENERAL, who, t, f"message {i} from {who}" + (" **bold** and `code`" if i % 17 == 0 else "")))
    t = t + timedelta(days=1)
    first = msg(GENERAL, ALICE, t, "Hey <@%d>, check <#%d> :) <:party:900000000000000050> ||spoiler|| "
                "https://example.com/page_one?a=1&b=2" % (BOB, ART),
                mentions=[USERS[BOB]], reactions=[
                    {"emoji": {"id": None, "name": "🔥"}, "count": 3, "me": False, "count_details": {"burst": 0, "normal": 3}, "burst_colors": [], "me_burst": False, "burst_me": False, "burst_count": 0},
                    {"emoji": {"id": "900000000000000050", "name": "party"}, "count": 1, "me": False, "count_details": {"burst": 0, "normal": 1}, "burst_colors": [], "me_burst": False, "burst_me": False, "burst_count": 0}],
                pinned=True, edited_timestamp=(t + timedelta(minutes=2)).isoformat())
    g.append(first)
    t = step()
    g.append(msg(GENERAL, BOB, t, "replying! ```py\nprint('<hi>')\n```", type=19,
                 message_reference={"message_id": first["id"], "channel_id": str(GENERAL), "guild_id": str(GUILD)},
                 referenced_message=first))
    t = step()
    g.append(msg(GENERAL, GONE, t, "", attachments=[
        {"id": "900000000000000070", "filename": "cat photo.png", "size": 2048, "url": "https://cdn.discordapp.com/attachments/x/cat.png",
         "proxy_url": "https://media.discordapp.net/x/cat.png", "content_type": "image/png", "width": 64, "height": 64},
        {"id": "900000000000000071", "filename": "notes.txt", "size": 12, "url": "https://cdn.discordapp.com/attachments/x/missing/notes.txt",
         "proxy_url": "https://media.discordapp.net/x/notes.txt", "content_type": "text/plain"}]))
    t = step()
    g.append(msg(GENERAL, OWNER, t, "", embeds=[{"type": "rich", "title": "Patch notes", "description": "Fixed **things**",
                                                  "color": 0x5865F2, "fields": [{"name": "A", "value": "1", "inline": True}]}]))
    t = step()
    g.append(msg(GENERAL, ALICE, t, "", type=7))  # member join system message
    t = step()
    g.append(msg(GENERAL, BOB, t, "", poll={
        "question": {"text": "Pizza?"}, "allow_multiselect": False, "layout_type": 1,
        "expiry": (t + timedelta(days=1)).isoformat(),
        "answers": [{"answer_id": 1, "poll_media": {"text": "Yes"}}, {"answer_id": 2, "poll_media": {"text": "No"}}],
        "results": {"is_finalized": True, "answer_counts": [{"id": 1, "count": 5, "me_voted": False}, {"id": 2, "count": 1, "me_voted": False}]}}))
    t = step()
    starter = msg(GENERAL, ALICE, t, "starting a thread", flags=32)
    g.append(starter)
    t = step()
    g.append(msg(GENERAL, BOB, t, "", message_reference={"type": 1, "message_id": first["id"], "channel_id": str(ART)},
                 message_snapshots=[{"message": {"type": 0, "content": "forwarded text", "embeds": [], "attachments": [],
                                                 "timestamp": t.isoformat(), "edited_timestamp": None, "flags": 0}}]))

    t = step()
    g.append(msg(GENERAL, BOT, t, "Rolled a 17", type=20, interaction={"id": "900000000000000080", "type": 2, "name": "roll", "user": USERS[ALICE]},
                 interaction_metadata={"id": "900000000000000080", "type": 2, "user": USERS[ALICE], "authorizing_integration_owners": {}}))

    for i in range(5):
        t = step(60)
        hist[ART].append(msg(ART, BOB, t, f"art post {i}"))
    hist[VOICE].append(msg(VOICE, ALICE, step(5), "voice text chat works"))
    hist[SECRET].append(msg(SECRET, OWNER, step(6), "you should never see this"))

    # threads: one active (from starter), one archived public, one archived private; forum posts
    th_active = int(starter["id"])
    th_pub, th_priv = sf(step(70)), sf(step(71))
    post1, post2 = sf(step(80)), sf(step(81))
    threads_active = [thread(th_active, GENERAL, "the thread", ALICE, False), thread(post1, FORUM, "Dark mode", BOB, False, tags=["900000000000000060"])]
    archived = {GENERAL: {"public": [thread(th_pub, GENERAL, "old thread", BOB, True)],
                          "private": [thread(th_priv, GENERAL, "private chat", OWNER, True, type_=12)]},
                FORUM: {"public": [thread(post2, FORUM, "Old idea", ALICE, True)], "private": []}}
    for tid, base in ((th_active, 90), (th_pub, 100), (th_priv, 110), (post1, 120), (post2, 130)):
        hist[tid] = [msg(tid, ALICE, step(base), f"in thread {tid} #1"), msg(tid, BOB, step(base + 1), f"in thread {tid} #2")]
    return hist, threads_active, archived


class FakeHTTP:
    """The handful of REST calls the exporter makes, answered like Discord would."""

    def __init__(self, hist, active, archived, denied=(SECRET,)):
        self.hist, self.active, self.archived, self.denied = hist, active, archived, set(denied)
        self.calls = []

    async def logs_from(self, channel_id, limit, before=None, after=None, around=None):
        self.calls.append(("logs", int(channel_id), after))
        if int(channel_id) in self.denied:
            raise AssertionError("exporter requested a channel it cannot read")
        msgs = self.hist.get(int(channel_id), [])
        if after is not None:  # discord.py sends after=0 for "from the beginning"
            msgs = [m for m in msgs if int(m["id"]) > int(after)][:limit]
        elif before:
            msgs = [m for m in msgs if int(m["id"]) < int(before)][-limit:]
        else:
            msgs = msgs[-limit:]
        return list(reversed(msgs))  # Discord returns newest first

    async def get_active_threads(self, guild_id):
        return {"threads": self.active, "members": []}

    async def _archived(self, channel_id, kind, before, limit):
        items = self.archived.get(int(channel_id), {}).get(kind, [])
        return {"threads": items[:limit], "members": [], "has_more": False}

    async def get_public_archived_threads(self, channel_id, before=None, limit=50):
        return await self._archived(channel_id, "public", before, limit)

    async def get_private_archived_threads(self, channel_id, before=None, limit=50):
        return await self._archived(channel_id, "private", before, limit)


async def file_server():
    tiny_png = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000"
                             "1f15c4890000000d49444154789c6360f8cfc0f01f0005000201ab5d3e8b0000000049454e44ae426082")

    async def handler(request):
        if "missing" in request.path:
            return web.Response(status=404)
        return web.Response(body=tiny_png, content_type="image/png")

    app = web.Application()
    app.router.add_get("/{tail:.*}", handler)
    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "127.0.0.1", 0)
    await site.start()
    port = site._server.sockets[0].getsockname()[1]
    return runner, f"http://127.0.0.1:{port}"


def make_client(http: FakeHTTP) -> tuple[discord.Client, discord.Guild]:
    intents = discord.Intents.default()
    intents.message_content = intents.members = True
    client = discord.Client(intents=intents)
    state = client._connection
    state.http = http
    state.user = discord.ClientUser(state=state, data=USERS[BOT])
    guild = discord.Guild(data=guild_payload(), state=state)
    state._add_guild(guild)
    return client, guild


class LocalExporter(export.Exporter):
    base = ""

    async def _download(self, url, dest, on_fail):
        return await super()._download(f"{self.base}/{quote(url, safe='')}", dest, on_fail)


async def run_export(out: Path, hist, active, archived, **flags):
    runner, base = await file_server()
    http = FakeHTTP(hist, active, archived)
    client, guild = make_client(http)
    args = argparse.Namespace(fresh=False, no_media=False, max_file_mb=0, concurrency=4, channels=None)
    vars(args).update(flags)
    LocalExporter.base = base
    try:
        await LocalExporter(client, guild, out, args).run()
    finally:
        await runner.cleanup()
    return http


def load(out: Path, name: str) -> dict:
    return json.loads((out / "data" / f"{name}.json").read_text(encoding="utf-8"))


def check(out: Path, hist):
    g = load(out, "guild")
    chans = {c["id"]: c for c in g["channels"] + g["threads"]}
    assert g["guild"]["name"] == "Test Server"
    assert chans[str(SECRET)]["error"].startswith("The bot can't see")
    assert not (out / "data" / "channels" / f"{SECRET}.json").exists()
    gen = load(out, f"channels/{GENERAL}")["messages"]
    assert len(gen) == len(hist[GENERAL]) == 259, len(gen)
    assert [m["id"] for m in gen] == sorted((m["id"] for m in gen), key=int), "messages must be oldest-first"
    assert len(g["threads"]) == 5, [t["name"] for t in g["threads"]]
    assert {t["name"] for t in g["threads"]} >= {"private chat", "Old idea", "Dark mode"}
    assert chans[str(VOICE)]["count"] == 1
    by = {m.get("content", "")[:9]: m for m in gen}
    first = next(m for m in gen if m.get("pinned"))
    assert first["reactions"][0] == {"emoji": "🔥", "count": 3}
    assert first["reactions"][1]["id"] == "900000000000000050"
    assert first["edited"] and first["mentions"] == [str(BOB)]
    reply = by["replying!"]
    assert reply["reply"]["id"] == first["id"]
    att = next(m for m in gen if m.get("attachments"))["attachments"]
    assert (out / att[0]["file"]).exists(), att
    assert "file" not in att[1], "failed download must drop the local path so the viewer uses the URL"
    assert any(m.get("type") == "new_member" and m.get("system") for m in gen)
    poll = next(m for m in gen if m.get("poll"))["poll"]
    assert poll["question"] == "Pizza?" and [a["votes"] for a in poll["answers"]] == [5, 1]
    assert next(m for m in gen if m.get("forwarded"))["forwarded"][0]["content"] == "forwarded text"
    assert any(m.get("thread") for m in gen)
    assert next(m for m in gen if m.get("command"))["command"] == {"name": "roll", "user": str(ALICE)}
    assert next(m for m in gen if m.get("embeds"))["embeds"][0]["title"] == "Patch notes"
    assert g["users"][str(ALICE)]["nick"] == "Al" and g["users"][str(ALICE)]["color"] == "#e67e22"
    assert g["users"][str(GONE)]["member"] is False
    assert sum(chans[str(GENERAL)]["authors"].values()) == 259
    assert (out / "assets" / "emojis" / "900000000000000050.png").exists()
    assert (out / "assets" / "guild" / "icon.png").exists()
    assert (out / "index.html").exists() and (out / "data" / "guild.js").read_text().startswith("__guild(")
    return g


async def scenario(out: Path):
    hist, active, archived = build_world()
    http = await run_export(out, hist, active, archived)
    check(out, hist)
    pages = [c for c in http.calls if c[1] == GENERAL]
    assert len(pages) == 3, pages  # 259 messages → 3 pages of ≤100

    # resume: two new messages arrive; only those should be fetched
    last = hist[GENERAL][-1]
    later = datetime.fromisoformat(last["timestamp"]) + timedelta(hours=1)
    hist[GENERAL].append(msg(GENERAL, BOB, later, "new after resume"))
    hist[GENERAL].append(msg(GENERAL, ALICE, later + timedelta(minutes=1), "another new one"))
    http = await run_export(out, hist, active, archived)
    calls = [c for c in http.calls if c[1] == GENERAL]
    assert calls[0][2] == int(last["id"]), calls  # resumed after the last saved id
    gen = load(out, f"channels/{GENERAL}")["messages"]
    assert len(gen) == 261 and gen[-1]["content"] == "another new one"
    assert len({m["id"] for m in gen}) == 261, "no duplicates after resume"


def test_end_to_end(tmp_path):
    asyncio.run(scenario(Path(tmp_path) / "export"))


if __name__ == "__main__":
    dest = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if dest:
        asyncio.run(scenario(dest))
        print("ok →", dest)
    else:
        out = Path(tempfile.mkdtemp()) / "export"
        asyncio.run(scenario(out))
        print("ok →", out)
