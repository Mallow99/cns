# CNS · Resume the live table

19 December 2026 · [Working agreement](AGENTS.md) · [Earlier checkpoints](CNS-NEXT.md) · [Illustrated Kobe fieldbook](docs/continuity/Kobe-1999-Fieldbook.pdf) · [Source notes and test plans](docs/continuity/KOBE-1999.md)

**Start a fresh chat with this**

> Pick up Mallow99/cns from HANDOFF.md on handoff/cns-functional-pickup. Read AGENTS.md and inspect the current worktree before touching it. Preserve local changes. If the private handoff is available, read START-HERE.md privately. Return to functional play. Rehearse one turn with a DM and two different witnesses. Report the first point where play stalls, a private detail leaks or an outcome is applied twice. Discuss changes to the experience with me before building them.

## Which copy do I have?

This handoff branch adds documentation, a fieldbook and an offline note helper to checkpoint 012, commit `e4a37cf5de2ea3bf932441f46e5b4efb68f0b5d3`. It leaves the game code at that checkpoint. A separate working copy contains later Pocket art, poses, field and Domain studies, editor changes and tests. Its source delta and private context are in the owner's companion archive. The branch alone is enough to rehearse the existing game.

Run `git status --short -uall` and `git log -1 --oneline`. If the later files already exist, continue there. Never reset or bulk stage that work to match this document. If restoring the archive, follow its instructions in a separate fresh worktree. Keep one builder active at a time. Check [CNS-NEXT](CNS-NEXT.md) for history and [ROADMAP](ROADMAP.md) for the backlog. Some entries reference local-only files or older priorities.

## What the table needs

The DM runs a live game over voice or text. Players describe intent, interrupt one another, roll and react. CNS handles where people stand, what each can see and what changed. A suggestion should be editable. The DM decides when to commit and narrate. A render must never hold the table hostage.

- Use a two-dimensional grid. Preserve chosen routes, distances, other figures' positions and persistent scenery. Exploration is free before initiative. Combat movement uses Agility. Five feet per cell and exact speeds remain trial values.
- Start with a hallway, doors and furnished rooms. A shelf starts with three books. Throw one and there are two left in every view. A chipped wall blocks passage. A breach creates an opening. A viewing hole has narrower consequences.
- Distinguish current sight, remembered scenery and unexplored space. A remembered room cannot reveal live movement behind a closed door. Keep DM knowledge out of client payloads as well as screenshots.
- Make personal art optional. A player who prefers to imagine their character should be able to participate with a simple readable marker. Keep named assignments and preferences private. This is a design constraint to check in the UI.
- Leave Notion read-only. Keep real sessions, private references, saves, invitation URLs, credentials and character sheets out of the repository. Check the owner's latest direction before interpreting a draft as a rule.

## First rehearsal proposed for the next session

The owner called visuals “kind of a, you know, side thing” and wants to get “back to the functional state”. A useful first result is a record of one playable turn. No new campaign rules are needed to run this check.

| Beat | What to do | Evidence to capture with fictional figures |
| --- | --- | --- |
| Set up | Generate a building. Seat A in the hall and B behind cover. Use isolated browser contexts and separate invitations. | Record both positions and what each seat actually received. |
| Explore | A approaches a closed door. Pause for DM review. Check an alternate route to the same destination. | No teleport, surprise reveal or movement of B. The actual route matters. |
| Interrupt | Declare a move aloud. Have an eligible second actor intervene before commitment. | Review pauses. Specify the proposed consequence and who rolls. Record one reported result. |
| Resolve | Confirm once, inspect the cost and positions, then undo and try a revision. | No duplicate roll, cost or side effect. Record exactly what undo restored. |
| Reveal | Compare a chipped surface, a viewing hole and a real opening. Hold the stage while the DM narrates. | Compare the witness and concealed views before and after release. Record an unsupported step as a gap. |
| Reconnect | Reload both seats. Revoke one invite. Check knowledge after restart using a disposable file. | The valid seat retains its knowledge. The revoked seat loses access. Distinguish knowledge persistence from full campaign recovery. |

Record the first pause, the DM's workaround, the expected result and a minimal reproduction. Compare with a real, consented paraphrase when available. Prioritize anything that exposes hidden information or changes the result. Ask before introducing new play rules, a new public host or a major UI change.

## Run locally

Use Node 24 with built-in SQLite. Browser QA uses Playwright and Chrome. Canvas tests need `@napi-rs/canvas`. These tools may be provided by the workspace separately from package.json. Check `node builders/run.mjs doctor` and read [the setup notes](CNS-NEXT.md). A local POSIX rehearsal can use the following.

```sh
node --test --test-reporter=spec test/*.test.mjs
node qa/private-seats.mjs
node qa/interception.mjs
node qa/moment.mjs
CNS_HOST=127.0.0.1 CNS_PLAYER_HOST=127.0.0.1 CNS_PLAYER_PORT=4188 node serve.mjs 4187 :memory:
```

Open the DM desk at `http://127.0.0.1:4187/`. On that local listener, `/play` is the development picker, `/#stage` is the shared view and `/#domain-test` is a renderer study. Use DM-issued links for the separate player listener on 4188. For a restart test replace `:memory:` with a new disposable SQLite path outside the repo.

**Keep the DM server local.** Setting PORT alone can bind it to all interfaces. The player listener has a separate allowlist. Public DM authentication, campaign export/import and a live remote rehearsal remain open. Do not expose the desk or assume an environment variable alone adds authentication.

## Where to trace a problem

| Question | Start here |
| --- | --- |
| Who rolled, who approves, when does an effect apply? | `core/resolve.mjs`, `core/rules.mjs`, `core/encounter.mjs`, `arena/fight.mjs`, `arena/interceptions.mjs` |
| Which room, floor and clock? | `arena/locations.mjs`, `arena/court.mjs`, `arena/session.mjs`, `arena/world.mjs`, `arena/travel.mjs` |
| Who can see or act? | `arena/seat.mjs`, `arena/seats.mjs`, `host/seats.mjs`, `host/invitations.mjs`, `serve.mjs` |
| How does the DM stage it? | `arena/panel.mjs`, `arena/prep.mjs`, `arena/screening.mjs`, `host/cinema.mjs`, `arena/cinema/event-worker.mjs` |
| How do views agree? | `arena/actors.mjs`, `arena/render.mjs`, `arena/render25d.mjs`, `arena/domain.mjs` |

## Visual decisions worth keeping

Preserve Pocket readability at play size. Use consistent pixel density across people, props and architecture. Draw custom poses for grips, sitting and weight shifts. Keep shoulders, sleeves and hands legible through a turn. Check backs, alternate clothing and silhouette before adding detail. The best flight study showed the broom travel to the hand, a held beat, lift and a flight past roofs. The environment sold the motion. Keep art experiments independent of combat resolution.

A complete Domain needs a visible cast, expanding boundary, capture and seal. Show what an outside witness sees on the same playable field. The interior can feel much larger, with distant forms, height and an implied horizon. Its art can extend beyond the playable area. An incomplete effect can occupy existing ground. An open form needs its own visual language. Give opponents different silhouettes and timing. Show a three-way stalemate clearly. Capture math, interior movement, camera defaults, clash thresholds and any manipulation scaling still need a ruling.

Checkpoint 012 supplies the study renderer. Later private studies demonstrate staging and projection. A film cannot establish live transport, seat privacy, sure-hit arbitration, costs, counters, burnout timing or persistence. Trace the existing rules before extending them. Keep binding vows and other roadmap work queued until the functional review identifies the next priority.

## References and old sessions

Use the [nine Kobe studies](docs/continuity/KOBE-1999.md) to test sightlines, movement, cover, light and prop scale. The maps are proposed scenes. Each source keeps its own date and license. For game references a title is enough. Record the specific interaction, what the player knows, what the DM can change and one thing worth trying in CNS.

For an old session, ask for one short paraphrase with permission. Include declaration, interruption, roll, ruling, changed state and witness knowledge. A recollection is useful if the original has disappeared. Mark reconstructed details. [Download the offline helper](docs/continuity/session-notes.html) and open the saved HTML locally. It only processes text supplied by the user. Review the draft manually before sharing. Keep the output private.

[Discord's data package](https://support.discord.com/hc/en-us/articles/360004957991-Your-Discord-Data-Package) covers the requesting account's own messages and omits manually deleted messages. [Request instructions](https://support.discord.com/hc/en-us/articles/360004027692-Requesting-a-Copy-of-your-Data). No server bot or full export is needed for this first pass.

## What was verified on 19 December

- Fresh checkpoint 012, explicit `test/*.test.mjs` selection, 178 passed. The older checkpoint summary quotes a different count. Use the command and tree above when comparing.
- Restored working delta, same selection, 197 passed. A clean application reconstructed the recorded source tree.
- On the restored copy, private seats, interception and moment passed using Playwright with system Chromium in place of the Chrome channel. That includes revision, renewed approval and narration while rendering. The old Revise direction timeout did not recur.
- These were local checks. Live Discord play, production hosting and a full combined table rehearsal remain unverified.
