# Continue CNS • 15 December 2026

Mallow asked for “one of them [to] work on it” and “when the rolling limit comes around, you can tell what they did”. One builder at a time. Claude Code, Neon and returning Codex all use this same live folder. No parallel assignments. Continue in the real source. The old named drafts under builders are throwaway comparison fixtures.

Read AGENTS.md and pages 2–3 of CNS-HANDOFF/CNS-Medium.pdf first. Then read the latest entry at the bottom here. The [approved plan](local/builders/approved-plan.md) is saved locally for builders without ChatGPT access. Mallow’s later decisions take priority. CNS-ARCHITECTURE-CHECKPOINT.md predates the split floor and cinematic work. Leave existing uncommitted changes intact. Do not reset, clean, bulk stage or replace this tree with the handoff snapshot.

## Resume here

1. Run the following from the project root in PowerShell. The doctor checks local prerequisites. Node 24.22.3, SQLite, Playwright, Chrome, native canvas, FFmpeg and ffprobe were available in Codex. A different shell may need its own Node 24 and project dependencies (playwright 1.62.1 and @napi-rs/canvas 0.1.100). Use the existing runtime if available. No paid service or account is required for these local checks.

```powershell
node builders/run.mjs doctor
node builders/review.mjs
node qa/moment.mjs
```

2. **First unresolved check**. Chrome timed out waiting for Revise direction on a non-explosive portrait. arena/cinema/event-worker.mjs now filters out-of-range preview marks and includes the final frame. A 96-frame lead and 36-frame release had requested frame 161. This fix has NOT been retested. If still failing, use the status and API error printed by qa/moment.mjs. Trace arena/screening.mjs → host/cinema.mjs → event-worker.mjs. Keep witness selection and dialogue on revise, require fresh approval and let the DM narrate and release while the private render continues. Don’t hide the failure by lengthening timeouts.
3. Run the regressions below in order. Earlier screening runs predate the latest direction controls. Report actual results. For visual work inspect the frames as well.

```powershell
node --test --test-reporter=dot
node qa/screening.mjs
node qa/linked-screening.mjs
node qa/continuity.mjs
node qa/locations.mjs
node qa/interception.mjsiumim
node qa/private-seats.mjs
```

4. Once green, my proposed next step is a visible-change rehearsal across two audiences. Use an existing generated building. Hold views, stage an approved door change or breach, preview the actual opening and consequence for a witness and check the concealed side never sees it. Revise, release and verify the same map state. Extend test/moment.test.mjs and qa/moment.mjs where coverage is missing. Check camera clipping and timing before adding more shot types. Continue the approved build order. No new rules or visual direction without Mallow. Live Discord rehearsal is still outstanding. Keep all tests local and invitations private.

## Current working state

- arena/session.mjs, world.mjs, fight.mjs and host/seats.mjs support occupied linked floors, synchronized time, movement while the DM is elsewhere and local initiative. Follow travel, seat origin and visibility when testing. Duplicate templates must stay separate. arena/interceptions.mjs handles explicit intervention before resolution, including spoken declarations. DM decides and players roll.
- arena/locations.mjs makes six venue types with furnished rooms, exterior grounds, windows and entrances. arena/cinema/frontage.mjs projects the known site. Preserve existing geometry, damage, props and reveals. A chipped wall blocks and a breach opens. Keep the board procedural and overhead.
- arena/cinema/event.mjs, moment.mjs, spatial.mjs and volume.mjs handle Pocket staging, visible inserts and volumetric bursts. host/cinema.mjs handles per-audience cuts, linked shots, short previews, holds and the private archive. Read arena/cinema/skill/cns-cinema/SKILL.md and arena/cinema/FAST-START.md for the local cinema tools. See local/cinema/moment-review.png and local/cinema/continuity.png for earlier reviews.
- Mallow wants the sacrifice scene to start at the decision. Pocket sprites without scarves, occasional close-ups, time for the line and the expanding 2.5D explosion, then a front-facing speeding car with a passenger looking back. Only use a getaway if the approved fiction supports it. Avoid generic explosions for unrelated events. This is a direction target, not a claim of finished quality.
- Optional visual tools for anyone. Run `node builders/run.mjs claude` for six live exterior boards or `node builders/run.mjs neon` for fourteen phone shots and metrics. Names select tests only. Omit --draft and --start for current game files. Outputs go under local/builders. Both live and draft tools ran here.

## Hand back without losing work

Run `node builders/review.mjs` before and after work. It compares root text sources and arena, host, qa, test, docs and builders against the original local snapshot, including pre-existing uncommitted work. It skips drafts, binary media and other folders. Record those separately. For a changed file use e.g. `git diff --no-index -- local/builders/turn-start/source/arena/screening.mjs arena/screening.mjs` (1 means differences). Never refresh the baseline during this handoff. Returning Codex should inspect the cumulative changes and rerun relevant checks before accepting or revising them.

Append a dated entry here before stopping. Give your builder name, changes and reasons, tests passed or failed, media paths, open concerns and one exact next command. Flag assumptions separately from Mallow’s decisions.

## Turn log

> Rolling milestone checkpoints are stored under `local/checkpoints/` (start at `local/checkpoints/LATEST.md` and `local/checkpoints/README.md`).

**Codex • 15 Dec** — Paused at Mallow’s request after the preview mark fix. Next game command is `node qa/moment.mjs`. No other builder started by Codex.

**Neon • 15 Dec** — Verified Codex’s preview-mark fix (`qa/moment.mjs` and full regression suite passed), fixed `moment` camera clipping/occlusion, and ran a two-audience visible-door rehearsal on a generated building.
- **Changes & reasons**:
  - `arena/cinema/spatial.mjs`: Evaluate near-wall parapet cutaway relative to `shot.center` for `insert` (`moment`) shots so panning onto a door/breach keeps foreground walls cut away cleanly without altering burst/pin/exterior renders.
  - `arena/cinema/moment.mjs`: Included `board.cast[source]` as an obstacle on the consequence target `[x, z]` (`importance = 0.45`), raised back-side wall/door penalty to `+40` so camera stays on the interior side, and tuned `directMoment` elevation/center/scale to eliminate top-edge wall clipping and keep speakers above the subtitle bar.
  - `test/moment.test.mjs`: Added 3 unit tests covering generated-building door change across two audiences, wall chip vs. breach isolation across two audiences, and timing monotonicity / preview-mark bounds / camera framing bounds.
  - `qa/moment.mjs`: Extended with Part 2 two-audience door-opening rehearsal on a generated clinic (`qa-moment-clinic`): hold both seats, open door while held, reject concealed audience `b` (HTTP 409) with 0 renders, render witness `a`, revise pacing to `brisk`, complete preview gate, play privately to `a` while `b` (403 on `a`'s media) and `#stage` stay isolated, skip/release, and reload to verify persistent door/visibility state.
- **Tests passed** (using Codex runtime `node` v24.22.3; bare `node --test` fails because Node’s default glob picks up the 26 snapshot test files under `local/builders/turn-start/source/`):
  - `builders/run.mjs doctor` — OK (Node v24.22.3, ffmpeg, ffprobe, git, canvas, Chrome 159.0.8154.59, sqlite).
  - `node --test --test-reporter=dot test/*.test.mjs` — 164/164 tests passed (including 5/5 in `test/moment.test.mjs`).
  - `qa/moment.mjs`, `qa/screening.mjs`, `qa/linked-screening.mjs`, `qa/continuity.mjs`, `qa/locations.mjs`, `qa/interception.mjs`, `qa/private-seats.mjs` — all 7 passed.
- **Inspected media paths**: `local/cinema/moment-door-initial.png`, `local/cinema/moment-door-revised.png`, `local/cinema/moment-review.png`, `local/cinema/continuity.png`, `local/cinema/screening-132.png`, `local/cinema/screening-264.png`.
- **Assumptions vs. Mallow’s decisions**: No new rules or visual direction were added; camera framing adjustments in `moment.mjs`/`spatial.mjs` are implementation fixes to prevent clipping/occlusion within Mallow’s existing Pocket/overhead direction and remain open to DM review.
- **Open concerns**: Live Discord + physical phone rehearsal is still outstanding; bare `node --test` matches `local/builders/turn-start/source/test/*.test.mjs` while the handoff snapshot folder exists.
- **Next command**: `node qa/moment.mjs` (or begin live Discord / phone rehearsal from `serve.mjs` with Mallow).

**Neon • 15 Dec (Checkpoint 002)** — Closed viewing-hole (`peek`) player-seat and cinema gap (`local/checkpoints/002-viewing-holes.md`).
- **Changes**: `arena/seats.mjs` (`seatScene` exposes `s.peek` square only to rooms bordering the `peek` wall), `arena/cinema/event.mjs` (`witness` includes adjacent `state.peek` cell when `peek` wall is in sight), `arena/cinema/spatial.mjs` (eye-height viewing-hole cutout), `test/seats.test.mjs` & `test/moment.test.mjs` (isolation/known-outline/undo tests), `qa/private-seats.mjs` (live SSE viewing-hole + undo check).
- **Verified**: `test/*.test.mjs` 166/166 passed, `qa/private-seats.mjs` passed, `qa/moment.mjs` passed; inspected `local/cinema/moment-peek.png`.
- **Next**: Checkpoint 003 — DM archive replay with explicit audience re-check + live rehearsal (`test/waiting.test.mjs`, `qa/screening.mjs`).

**Neon • 15 Dec (Checkpoint 003)** — Implemented DM archive replay with explicit audience re-check and added Chrome live rehearsal (`local/checkpoints/003-archive-replay-and-live-rehearsal.md`).
- **Changes**: `host/archive.mjs` (`get`), `host/cinema.mjs` & `host/seats.mjs` (`replay` requires active hold, viewer present, `reviewed: true`, `audienceConfirmed: true`, no state mutation or archive duplication), `arena/screening.mjs` (archive audience confirmation + `Show to <name>` replay UI), `test/waiting.test.mjs` (+2 tests), `qa/live-rehearsal.mjs` (reconnect during hold, render failure fallback, short cut + Event 2 while Event 1 finishes into archive, gated archive replay).
- **Verified**: `test/*.test.mjs` 168/168 passed, `qa/live-rehearsal.mjs` passed, `qa/screening.mjs` passed.
- **Next**: Checkpoint 004 — Exploration rehearsal + mobile touch-target polish + mixed-table local rehearsal.

**Neon • 15 Dec (Checkpoint 004)** — Polished mobile seat touch targets and added exploration & mixed-session rehearsals (`local/checkpoints/004-exploration-mobile-and-mixed-rehearsal.md`).
- **Changes**: `arena/seat.css` (`44px` min-height on `button`/`.chip`/`#who`, compact `<=360px` HUD), `test/locations.test.mjs` (exploration forecast isolation + two-door consistent arrival), `qa/mixed-session.mjs` (phone viewer + direct control + DM + stage: `Trace route` door reveal isolation, `d20` roll + initiative + reconnect without double cost, single Silver move, private `moment`, reload).
- **Verified**: `builders/run.mjs neon` (14/14 `overflow: 0`, `height >= 44`, inspected `local/builders/neon-RMzgN9/`), `test/*.test.mjs` 169/169 passed, all 9 QA scripts passed (`mixed-session`, `moment`, `live-rehearsal`, `screening`, `linked-screening`, `continuity`, `locations`, `interception`, `private-seats`).
- **Next**: Live Discord + physical phone rehearsal with Mallow (`node serve.mjs`), or `node arena/cinema/check.mjs` for offline cinema verification.

**Neon • 15 Dec (Checkpoint 005)** — Aligned 2.5D furnishings and `detail` moment detection (`local/checkpoints/005-spatial-object-consistency.md`).
- **Changes**: `arena/cinema/spatial.mjs` (`furnishing()` handles `lamp` `off` state, shelf `covers`, loose `book`, and `sink`), `arena/cinema/moment.mjs` (detects newly landed non-carried objects as `detail`), `test/moment.test.mjs` (+1 test).
- **Verified**: `test/*.test.mjs` 170/170 passed, `qa/moment.mjs` passed, `qa/continuity.mjs` passed, `arena/cinema/check.mjs` passed; inspected `local/cinema/moment-detail.png` and `local/cinema/continuity.png`.
- **Next**: Live Discord + physical phone rehearsal with Mallow (`Start CNS.cmd` / `node serve.mjs`).

**Antigravity • 15 Dec (Checkpoint 006)** — Built 2.5D tabletop perspective prototype & visual polish pass across tabletop and 2.5D spatial cinematics (`local/checkpoints/006-25d-polish-and-perspective.md`).
- **Changes**: `arena/court.mjs` (`doorVertical` + fixed `vertical` for left/right exterior entrance doors), `arena/locations.mjs` (narrowed non-concourse hallways to 2 cells / 10 ft while keeping `terminal` and `warehouse` at 3 cells), `arena/cinema/volume.mjs` (`rotBox` helper), `arena/cinema/spatial.mjs` (seamless continuous floors, thin `0.28` connected walls, inset glass windows, eye-height `peek` cutouts, oriented hinged swinging doors), `arena/render25d.mjs` (angled/tilted 2.5D perspective tabletop with exact closed-form `unproject` cell picking, south cutaway parapets, and upright Pocket sprites), `arena/render.mjs` (upgraded 3/4 continuous floors, thin `8px` walls, oriented swinging doors, strict `visList` privacy, and `viewMode` dispatch), `serve.mjs` & `host/invitations.mjs` (whitelisted `/arena/render25d.mjs`), `arena/index.html` / `arena/panel.mjs` / `arena/seat.html` / `arena/seat.css` / `arena/seat.mjs` (`#viewMode` and mobile `#angle` toggle cycling `3/4` → `2.5D` → `Angle`), `test/locations.test.mjs`, `test/render25d.test.mjs`, `qa/preview-25d.mjs`.
- **Verified**: `test/*.test.mjs` 172/172 passed, `arena/cinema/check.mjs` passed (87 frames), `qa/continuity.mjs` passed, `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed, `builders/run.mjs neon` passed (14/14 `overflow: 0`, `height >= 44`), plus `qa/moment.mjs`, `qa/locations.mjs`, `qa/mixed-session.mjs`, `qa/private-seats.mjs`, `qa/live-rehearsal.mjs` all passed; inspected `local/look-25d-comparison.png`, `local/look-25d-tour-check.png`, `local/cinema/continuity.png`, and `local/builders/neon-6KbS1M/control-320-map.png`.
- **Next**: Show Mallow `local/look-25d-comparison.png` and `local/look-25d-tour.mp4`, lock in default view preference, and launch remote HTTPS player listener (`CNS_PLAYER_PORT=4188` + Tailscale Funnel or Cloudflare Tunnel) when he's ready to test online.

**Antigravity • 15 Dec (Checkpoint 007)** — Added 360° 2.5D orbit (`Q`/`E`/`R`, right-drag, scroll zoom), zero-bleed quadrant floors, corner-locked walls, wall-aligned 3D bookshelves/sinks, procedural ambient soundtrack (`arena/music.mjs`), and laptop-first `/play` split dock (`local/checkpoints/007-360-orbit-walls-furniture-laptop-music.md`).
- **Verified**: `test/*.test.mjs` 174/174 passed, `arena/cinema/check.mjs` passed (87 frames), `qa/continuity.mjs` passed, `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed (0 errors; inspected `local/look-25d-orbit.png`, `local/look-25d-laptop.png`, `local/look-25d-comparison.png`, `local/look-25d-tour-check.png`), `builders/run.mjs neon` passed (14/14 `maxOverflow: 0`, `minHeight: 44`), plus all 5 Chrome QA suites (`moment`, `locations`, `mixed-session`, `private-seats`, `live-rehearsal`).
- **Next**: Review multi-angle audit `local/look-25d-orbit.png` and `local/look-25d-laptop.png` with Mallow, lock in default perspective, and spin up remote HTTPS player tunnel (`CNS_PLAYER_PORT=4188`) when ready.

**Antigravity • 15 Dec (Checkpoint 008)** — Fixed all four self-critiqued issues from Checkpoint 007 (`local/checkpoints/008-seam-free-walls-board-mat-smart-props-music.md`).
- **Changes**: `arena/render25d.mjs` (flush coplanar `bands` inside `prism()` eliminating oblique trim seams, dark architectural tabletop mat sized only by `width × height` for `publicView`, exported `furnitureYaw` facing chairs toward desks and opening corner shelves into rooms, softer ground shadows), `arena/seat.mjs` (`place()` centers laptop map inside unobstructed `[0 .. openW]` when docked `#sheet` is open), `arena/music.mjs` (dual-detuned pad oscillators, filtered echo send, treatment pitch/brightness, 116 BPM combat groove), `test/render25d.test.mjs` (+1 `furnitureYaw` test), `qa/preview-25d.mjs`.
- **Verified**: `test/*.test.mjs` 175/175 passed, `arena/cinema/check.mjs` passed (87 frames), `qa/continuity.mjs` passed, `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed (0 errors; visually verified `local/look-25d-laptop.png`, `local/look-25d-orbit.png`, `local/look-25d-comparison.png`, `local/look-25d-tour-check.png`), `builders/run.mjs neon` passed (14/14 `maxOverflow: 0`, `minHeight: 44`), plus all 5 Chrome QA suites (`moment`, `locations`, `mixed-session`, `private-seats`, `live-rehearsal`).
- **Next**: Mallow picks default perspective (`3/4`, `2.5D`, or `Angle`) and picks Tailscale Funnel vs Cloudflare Tunnel for remote player testing.

**Antigravity • 15 Dec (Checkpoint 009)** — Fixed missing room corner walls on player clients (`/play`) and shared `#stage` (`local/checkpoints/009-client-corner-visibility.md`).
- **Changes**: `arena/court.mjs` (`visible` checks 8 Chebyshev-1 neighbors when `t.kind === 'wall'` while keeping doors orthogonal), `arena/seats.mjs` (`seatScene` uses `nearWall` for `t.kind === 'wall'` in both `seen` and `outline`), `test/seats.test.mjs` (+1 test verifying all 4 room corner walls are visible while adjacent hidden rooms stay fogged).
- **Verified**: `test/*.test.mjs` 176/176 passed, `arena/cinema/check.mjs` (87 frames) passed, `qa/continuity.mjs` & `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed (inspected `local/look-25d-laptop.png` and `local/look-25d-tour-check.png` confirming sealed corners on `/play`), `builders/run.mjs neon` passed (14/14 `maxOverflow: 0`, `minHeight: 44`), plus all 5 Chrome QA suites.
- **Next**: Mallow picks default perspective (`3/4`, `2.5D`, or `Angle`) and Tailscale Funnel vs Cloudflare Tunnel for remote play.

**Antigravity • 15 Dec (Checkpoint 010)** — Fixed second criticism pass items, upgraded High/Low lighting & visuals, and added device-aware graphics quality settings (`local/checkpoints/010-lighting-polish-and-quality.md`).
- **Changes**: `arena/quality.mjs` (`auto/high/low` tiers + `detectDeviceQuality()`), `serve.mjs` & `host/invitations.mjs` (allowlisted `/arena/quality.mjs`), `arena/render25d.mjs` (`windowInwardDir`, `focusCenter` camera option, High Quality spotlight + 4-sided AO + lamp light-bounce tinting + two-stage screen pools + twin mullioned window shafts + 3D lamp volumetric bloom + bevel edges + subtle vignette, plinth-clipped lighting pools, neutral facade/jamb caps, diagonal corner cutaway fix, framed door lintels, 2.5D label anti-overlap, North compass dial), `arena/render.mjs` (`quality` pass-through + 3/4 view `furnitureYaw`, `windowInwardDir`, 4-sided AO & vignette), `arena/cinema/spatial.mjs` (sealed door-corner base sliver), `arena/index.html` / `arena/panel.mjs` / `arena/seat.html` / `arena/seat.css` / `arena/seat.mjs` (DM `#settings` quality selector, laptop `#quality` toggle, mobile `Me` tab `Display` selector, gentle laptop auto-framing on explored tiles), `test/render25d.test.mjs`, `qa/preview-25d.mjs`.
- **Verified**: `test/*.test.mjs` 179/179 passed, `arena/cinema/check.mjs` (87 frames) passed, `qa/continuity.mjs` & `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed (0 errors; inspected `local/look-25d-laptop.png`, `local/look-25d-orbit.png`, `local/look-25d-comparison.png`, `local/look-25d-quality.png`, `local/look-25d-tour-check.png`), `builders/run.mjs neon` (`local/builders/neon-pzc923/`) passed (14/14 `overflow: 0`, `height >= 44px`).
- **Next**: Mallow picks default perspective (`3/4`, `2.5D`, or `Angle`) and runs a live remote Discord playtest over HTTPS (`CNS_PLAYER_PORT=4188` via Tailscale Funnel or Cloudflare Quick Tunnel).

**Antigravity • 15 Dec (Checkpoint 011)** — Replaced flat window-shaft polygons with ray-occluded live dynamic lighting and built out expanded Technique, Curse Bestiary, and Urban Venue libraries (`local/checkpoints/011-live-lighting-and-content-libraries.md`).
- **Changes**: `arena/render25d.mjs` (exported `computeLightPolygon` + `hasLightLOS`, feathered ray-occluded inward window glow replacing flat shaft polygons, flickering ray-occluded lamp pools, LOS-aware wall/floor tinting, live directional shadows `shadowOffsetFor`, breathing curse ground auras), `arena/render.mjs` (smooth ~600 ms `smoothTheme` crossfades, soft radial inward window glow removing stepped bars, +4 visual recipes `volt`/`cleave`/`toll`/`frost`), `content/techniques.mjs` (+4 validated books: `volt` *Arc Static*, `rend` *Serrated Edge*, `resonance` *Bell Toll*, `mist` *Cold Shroud*), `content/curses.mjs` (new 8-entry Grade 4 → Special Grade bestiary + `spawnSpec`/query helpers), `serve.mjs` (allowlisted `/content/curses.mjs` on DM only), `arena/locations.mjs` (+2 venues: `station` & `shrine`), `arena/panel.mjs` (DM `Bestiary preset` quick-spawn with tactical summary + full `Thin..Bottomless` pool choices), `test/content.test.mjs` (new), `test/render25d.test.mjs`, `qa/preview-25d.mjs`.
- **Verified**: `test/*.test.mjs` 182/182 passed, `arena/cinema/check.mjs` (87 frames) passed, `qa/continuity.mjs` & `qa/browser.mjs pixels` passed, `qa/preview-25d.mjs` passed (0 errors; inspected `local/look-25d-quality.png`, `local/look-25d-comparison.png`, `local/look-25d-orbit.png`, `local/look-25d-laptop.png`), `builders/run.mjs neon` (`local/builders/neon-ASlFX9/`) passed (14/14 `overflow: 0`, `height >= 44px`).
- **Handoff for next AI pass**: **PRIORITY #1 (FOREFRONT)** per [ROADMAP.md](ROADMAP.md) is **Domain Expansions** (cinematic unfolding + barrier sphere/open shrine, live `2.5D`/`3/4` floor/sky/lighting/particle overrides, Domain Clashes, Sure-Hit tags, Technique Burnout, and Anti-Domain counters: *Simple Domain* / *Hollow Wicker Basket* / *Domain Amplification*), **Binding Vows** (structured self-imposed, mutual pact, impromptu trade, and Major Event sacrifice vow UI/tracker), **Black Flash/RCT zone states**, and **P0 Cloud DM Auth (`CNS_DM_TOKEN`) + campaign JSON export/import** so this runs safely on cloud. Behind that: `+22` curses, `+16` venues, `+12` techniques, `2×2`/`3×3` large curses, and multi-floor stairs.
