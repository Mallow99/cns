# Player seats and table look · handoff

13 December 2026. Read [AGENTS.md](AGENTS.md) first. This note covers the player-screen work and the visual style test from this session. Mallow's own words are quoted exactly. Everything else is the builder's summary or proposal and says so.

Branch `feature/player-seats`. Commits `3560ae1` (first commit of the whole workspace plus seats) and `af10fb1` (style test). Movies, zips and movie-embedded HTML players are ignored by git and stay in the folder. Run `node serve.mjs` (or **Start CNS.cmd**), then open the [DM table](http://127.0.0.1:4187/), a [player seat](http://127.0.0.1:4187/play) and the [style test](http://127.0.0.1:4187/#style-test). `node --test` passes 86 tests.

## What is built and working

- **Per-character views at `/play`.** Each party member sees only rooms they have seen (`s.sees`, line of sight through open doors, DM can show or hide per character) and outlines of rooms whose layout they know. Layout knowledge is saved in `local/seats.sqlite`. The host builds each view, so the full scene, the log, hidden figures and other seats never reach a player's page. Code: [arena/seats.mjs](arena/seats.mjs), [host/seats.mjs](host/seats.mjs).
- **Player tools** in [arena/seat.mjs](arena/seat.mjs):
  - **Map.** The player drags their figure. A ghost copy and pixel footprints follow, dragging back rewinds the route, and routes follow the table's corner rule. **Every move waits for the DM's Approve or Decline**, and the route shows in amber on the DM map.
  - **Act.** Typed actions reach the DM. **Rule…** loads the words into the ruling box.
  - **Dice.** Rolled on the server.
  - **Me.** The player's own card.
- **DM sidebar** has **Player requests** and **Player seats** (layout and sight per character). Code is in [arena/panel.mjs](arena/panel.mjs).
- **Pocket figures** on the DM board, the Discord stage and the seats, in [arena/render.mjs](arena/render.mjs).
- Docs: [README.md](README.md) (Player seats section), [DECISIONS.md](DECISIONS.md) items 5 to 7, [docs/player-seats/OVERVIEW.md](docs/player-seats/OVERVIEW.md) (what a seat is, should be and could add).

## Mallow's words this session, in order

- "I think id rather you start on building the actual thing instead of just cutscenes, based on what ive said to players, how ive described it, and what i want"
- "What happened to the visuals we said we were going to use? we said we would use pocket/stride" → "Use Pocket instead"
- "do an overview look and try and give players their own thing". Picked all four player tools.
- "this doesnt look that good, players should be able to drag their path and move like that, with me confirming or denying actions". Chose the ghost figure. Then: "its hard to retrace steps, the ui kinda sucks, overall it doent look that appealing, idk im just not liking it" → after the rework: "Looks better"
- "this actually isnt the best, i dontlike the way the bars look, and the textures arent that good, espescially the way the doors look if im being honst, nothing looks that good either"
- "Make a style test, but compare more to previous looks from astra 6.3 so you can have a reference" / "the previous work on it before this session was from astra." Astra 6.3 is the builder before this session: the Annex field study, the Breach 07 board and Platform 04.
- "that style look good, but we should keep in mind the scaling of things and how they look, like the urse looks weird, and then we should also keep in mind spaces for 5ft"
- "its still not the best if im being honest, i mean its better but the curses look worse and the letters are harder to read"
- "well now i think they might be too big, the curse atleast, ehhh... i feel like your erally gonan have to consider stuff going over it."
- Chose: **the DM picks each curse's size** and **name tags show only for the selected figure or on tap**.
- Latest, on the style test: **"im not really a fan of it, but its not terrible."**

## Style test · status: not approved

The [style test](arena/style-test.mjs) draws Records and the hallway in a three-quarter view next to the live table. Images: [comparison](docs/style-test/comparison.jpg), [close-up](docs/style-test/closeup.jpg). **The live table still uses the old flat look.** Do not convert it until Mallow approves a look.

**Decided by Mallow:**

- The DM sets each curse's size: 1 square, 2 × 2 or 3 × 3.
- A full name tag shows only for the selected figure, and briefly on tap.

**Builder's rules from his feedback, applied in the test and not yet confirmed as final:**

- One square is 5 ft (22 px).
- A one-square curse gets a small version of its own design. The test's small Fare Eater is drawn from `monster()` kind `ticket` in [arena/actors.mjs](arena/actors.mjs). Large curses use the original Platform 04 art at 1×. Never shrink art by a fraction.
- Art may rise into the square behind it, for height. It is clipped at the sides and bottom of its own squares.
- Corner ticks in the figure's colour mark its squares.
- Lettering is bold and outlined.
- There is a faint 5 ft grid and a scale bar.

**What the test changes visually (builder's work, mixed reaction):**

- Walls have a front face with paper and wainscot.
- Doors are framed with a handle.
- Floors have planks, flagstones and brick.
- Window shafts and lamp pools light the rooms.
- Crates and shelves have front faces.
- The proposed status bar is one solid framed bar that turns amber then red. It is unconfirmed.

**Open:**

- What specifically would make Mallow like the look. Ask for a reference image if he has one.
- The proposed bars.
- **Walls fill whole 5 ft squares** in every floor plan, which makes them read as 5 ft thick. Moving walls onto square edges would change floor plans, movement, sight and wall-breaking. Raised, not answered.

## Known gaps

- **Local only.** Anyone at `/play` can pick any character, and any local page could read `/api/table/requests`. Remote play needs invitations and DM authentication first.
- **No real touchscreen test.** Drags were tested with a mouse and simulated pointer events.
- **The live table still squeezes curse art** (`pocketCurse`/`curseSize` in [arena/render.mjs](arena/render.mjs)), which breaks the size rule above. Fix this when converting the table.
- **Viewing holes from wall breaks do not show on seats.** Rooms are keyed by floor plus index, so deleting or reordering rooms would shift saved layouts.
- **Beam Clash Animation 01** is another builder's work in progress. It was committed as found and not changed.

## Suggested next steps (builder's proposal)

1. Get Mallow's reaction to a specific reference before more style passes.
2. Decide the wall question.
3. Convert the live renderer to the approved look and add a curse size field to figure editing.
4. Remote access with invitations.
