# CNS architecture checkpoint

Mallow asked for “only the architecture that requires high” before continuing on Medium. The [approved plan](https://chatgpt.com/space/page_666145a1491481918c507eb1a05f0dc2) covers a larger product. The Medium build now connects the core interfaces to the local DM table. The local rehearsal covers two witness perspectives. Live Discord readiness still needs a table test.

## World and rulings

- Keep the session as the sole writer. A new floor has a UUID. Older maps keep the old template key for saved room permissions. Existing legacy copies with the same key remain ambiguous.
- Browsing saved floors and moving people are separate operations. Use `book.travel(previous, destination(freshFloor), { a: entryCell })` for first entry and the stored place ID for a return. Never pass a regenerated floor to replace one already visited. Inventory keeps its origin and local slot. Occupied arrival cells, unresolved local effects and departures from active initiative need DM attention.
- `book.propose(view, intent)` opens a decision. Call `intercept(id, action)` any time before resolution. Get a fresh `review()` after each change. `approve(review, rulings, resolver)` validates perception, reach and costs, runs the trusted resolver on a clone and commits once. Feed any AI suggestions through editable DM review. Never give a provider the resolver. A changed revision invalidates the proposal.
- Local initiative accepts explicit participants. Blank rolls in the DM dialog leave people out. Reveal and join are separate. New arrivals enter on the next round. Outside movement currently uses one Agility-based movement allowance per round as a trial. The clock advances at round boundaries. Switching scenes catches up elapsed time without simulating offscreen turns.
- `traceRoute` stops at the first discovery. A committed approach returns a ruling request. The DM can use a player's reported roll, modifier and DC or rule directly. Check the editable consequence before applying it. Players choose Cautious or Committed. Speed controls automatic routine exploration on known ground.
- `preparation(book, generate)` ranks private candidates, requests visible arrival first for a surprise, and expands after placement. A changed location rejects stale work. The local generator supplies furnished interiors for six venue types. The DM can prioritize or exclude destinations. The ranker uses recent actions, suggestions and venue connections. It takes the top 40 percent including ties and explicit likely places. This is a heuristic. No external AI provider is needed. The local generator can build the full floor immediately even on surprise arrival. Only revealed rooms appear to players.

## Presentation

On the local DM host, use `node arena/cinema/event-cli.mjs publication` to get the revision. Use `hold REV` **before** committing an outcome to the map, after the decision window closes. Check that the hold succeeded. It freezes seats and the shared stage. An interrupted host resumes behind a curtain. The DM can always use `release REV` with the current revision.

After the outcome settles, inspect the permitted view and use `prepare FILE REV --major`. A view may include a sequence of shots. An explicitly disclosed `witness` shot binds only the witness and omits source geometry. Supply its own script with the role `witness`. The DM must review the script and output for inappropriate disclosure. No AI provider runs in these checks.

Use `status REV` for deadlines and cut tokens. A shorter authored alternative uses `short FILE REV TOKEN` for the same audience. Review each cut before `play TOKEN REV --reviewed`. Playback completion or skip releases the hold. Cancel stops attached production and keeps the hold until explicit release. Table changes detach production from playback. The DM archive retains completed takes in SQLite. Use `archive` and `archived PRODUCTION CUT CHARACTER`. In-flight renders do not survive process exit.

## Player access

The original server stays on loopback for DM rehearsal. Never forward that server. Create link issues a private view or control grant for one character. Revoke it from the DM controls. By default links work only on this computer. For a separately hosted player origin, serve.mjs accepts CNS_PLAYER_PORT on loopback and CNS_PLAYER_ORIGIN for the HTTPS player proxy. The host integration can issue a one-use link with `app.players.issue(character, 'view' | 'control')` and revoke by grant ID. Use a dedicated HTTPS origin for the player listener. Grants are in memory and expire on restart. No network deployment was performed.

## DM controls now connected

In Floors & saves, choose Travel to new or Travel to. Select a traveler and click a destination square, or focus the map and use arrow keys and Enter. Leave behind removes the selected placement. Unplaced figures stay at the source. The stage pauses on arrival. Return switches to an occupied map without moving figures. New still creates an independent map with a template cast.

Use Hold views while the stage is live and settled. Wait for confirmation before changing the scene. Player controls pause, the stage keeps its prior frame and new connections receive the held view. Release views asks for confirmation. The separate Pause stage control covers the stage entirely.

## Play a resolved event

Mallow said “It should be once the player decides their sacrifice.” Wait for that choice. Open Major event on the selected source. Adjust CE, token cost, losses, deaths, conditions, chips, breaches and reveals independently. An approved death requires zero HP. A player or the DM may add an interception until resolution. Confirm perception, reach and costs. A successful stop spends the approved intervention costs and cancels the original action. Hold views and resolve keeps the old player view while the DM sees the result. If production fails, review the held state and use Release views when appropriate.

In Cinema choose a witness, a source and the held opening. A human opponent uses Pocket art without getting a party seat. Pinned at wall requires an adjacent standing captor and a visible wall behind the victim. The camera compares both sides using only permitted scenery and actors. The optional line is captioned. The ferry exterior is an authored angle. Use it only for an established matching exterior with a witnessed breach. Otherwise the shot remains inside the current map. The coastal highway is a separate disclosed passenger shot. The driver and passenger must be distinct, alive and visible to that seat. Nothing from the origin map is sent with it.

Review every seat's clip before playback. A short Pocket cut can run alongside the full render. Shared Discord stage defaults to private. Approve a specific clip for everyone only after checking its contents. The DM archive stays private. A stage share never sends an invitation or starts Discord streaming.

## Reproducible checks and limits

- Run `node --test` and `node qa/last-reserve.mjs` from the root. Add `--clinic` for the second location and `--board` for stills only. The private rehearsal combines separately scoped perspectives for the DM. It is not a player delivery path. The local video includes bright flashes. The test line “Keep driving.” and cast are rehearsal choices.
- The test fixture uses a generated ferry hallway and a furnished clinic pharmacy with the wall rotated 90 degrees. Neither test changes campaign saves. Review the cut on the actual map for occlusion and timing. Camera placement is heuristic.
- Run `node qa/screening.mjs`, `node qa/interception.mjs`, `node qa/locations.mjs`, `node qa/private-seats.mjs` and `node qa/browser.mjs` with each of flow, rules and prep. These use throwaway local sessions. Rendering needs the canvas package and ffmpeg.
- Still to validate at a live table are Discord streaming, real mobile latency, simultaneous spoken and device interventions and pacing with the DM. The host presents one active floor at a time. Split parties retain their saved positions between floor switches. Simultaneous live play across floors and autonomous direction of arbitrary new scenarios remain open. No public deployment, invitation delivery or paid generation was performed.
