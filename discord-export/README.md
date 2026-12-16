# Discord server export

Exports one Discord server into a folder you can open offline: every text,
voice-chat, announcement and forum channel, every thread (active, archived and
private), attachments, avatars, custom emoji, roles and the member list. It comes
with a browsable viewer (`index.html`) plus raw JSON for anything else.

It uses a **bot** account. That's the route Discord allows. Tools that log in as
your own user account break the Terms of Service and can get the account flagged.

## What you get

```
exports/<Server>-<id>/
  index.html              ← open this. Channels, threads, search, overview and stats
  data/guild.json         server info, roles, emoji, members, channel list with counts
  data/channels/<id>.json one file per channel/thread, every message oldest → newest
  assets/attachments/…    every uploaded file, by channel
  assets/avatars/ emojis/ stickers/ guild/
```

The `.js` files beside the JSON hold the same data. They let the viewer work from
a plain double-click with no web server.

Each message records author, timestamps, edits, content, replies, forwards,
attachments, embeds, reactions with counts, stickers, polls with results, pins,
slash-command use, system events (joins, boosts, pins) and any thread it started.

## Setup (about 5 minutes, once)

1. **Install Python 3.10+**, then in this folder:
   ```
   pip install -r requirements.txt
   ```
   On Windows you can skip this: `export.cmd` sets up its own environment the first time.

2. **Create the bot.** Go to <https://discord.com/developers/applications> → **New Application** → any name.
   - Go to **Bot** and click **Reset Token**, then copy it.
   - On the same page, under **Privileged Gateway Intents**, turn on
     **Message Content Intent** and **Server Members Intent**. Save.
     Without Message Content, every message comes back blank.
   - Make a file named `.env` here (copy `.env.example`) containing:
     ```
     DISCORD_TOKEN=paste-the-token-here
     ```

3. **Invite it.** Run `python export.py --list`. The script prints two invite links.
   - **Administrator** sees every channel, including private ones. This is the simplest choice for a one-time rip of your own server.
     Kick the bot afterwards.
   - **Read-only** only requests View Channels, Read Message History and Manage Threads. Any channel hidden from @everyone
     also needs the bot's role added to it. Otherwise that channel shows up as "not exported".

## Run it

```
python export.py                     # if the bot is in one server
python export.py --guild 1234567890  # if it's in several (--list shows IDs)
```

On Windows: `export.cmd` or `export.cmd --guild 1234567890`.

Then open `exports/<Server>-<id>/index.html`.

**Run it again any time.** It only fetches messages newer than the last run.
If it gets interrupted, re-run the same command. Finished channels are skipped,
and big channels checkpoint every 20,000 messages.

### Options

| flag | what it does |
|---|---|
| `--guild ID` | which server |
| `--out DIR` | output folder (default `exports/<Server>-<id>`) |
| `--channels ID,ID` | only these channels and their threads |
| `--fresh` | re-pull everything instead of resuming. Use this to pick up edits and deletions in old messages |
| `--no-media` | text only. The viewer links to Discord's copies of files instead |
| `--max-file-mb N` | skip attachments bigger than N MB |
| `--no-members` | don't request the member list. Use this if you can't enable Server Members Intent |
| `--concurrency N` | parallel file downloads (default 8) |

## Things worth knowing

- **Download the files now, not later.** Discord's attachment links are signed and
  expire after about a day. The copies in `assets/` are the ones that last. If a
  download failed, the viewer falls back to Discord's link, which may be dead.
- **Time.** Discord serves 100 messages per request, and discord.py handles the
  rate limits. Expect a few thousand messages a minute. A big server can take hours.
  Attachments are usually what fills the disk.
- **Hidden channels.** The bot only sees what its role can see. The summary at the
  end and the viewer's Overview list anything it couldn't read.
- **Not included:** DMs and group DMs (bots can't read them), voice/audio,
  who-reacted lists (only counts), deleted messages, and images inside link
  previews (the embed keeps Discord's link).
- **The token is a password.** If it leaks, reset it on the Bot page. `.env`
  is git-ignored.

## Tests

```
pip install pytest
python -m pytest tests/
```

The test builds a fake server inside discord.py with real Guild, channel and
Message objects. It fakes Discord's REST paging and serves downloads locally. It then runs a
full export and a resume and checks the output. No token or network is needed.
