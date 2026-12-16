# CNS Engine | DM table

> **Active Priority #1 ([ROADMAP.md](ROADMAP.md) · [CNS-NEXT.md](CNS-NEXT.md))**: **Domain Expansions** (cinematic unfolding + barrier domes, live 2.5D/3/4 visual terrain & lighting overrides, Domain Clashes, Sure-Hit effects, Technique Burnout, and Anti-Domain counters like *Simple Domain* / *Hollow Wicker Basket* / *Domain Amplification*), **Binding Vows** (self-imposed vows, mutual pacts, impromptu combat trades, and sacrifice vows), **Black Flash / RCT / Maximum Techniques**, and **Cloud DM Auth (`CNS_DM_TOKEN`)**.
> Deployable to cloud via [Dockerfile](Dockerfile) / [render.yaml](render.yaml) (`npm start`, `npm test`).

For Mallow’s finished Avery and Tower cutscenes, start with the [Breach 07 handoff](HANDOFF-BREACH-07.md). It includes the approved movies, a shot guide, rebuild instructions and a separate player feedback record. Keep new visual tests in separate files.

Open [the table](http://127.0.0.1:4187/). After a restart, double-click **Start CNS.cmd** or run `node serve.mjs` from this folder with Node 24 or newer. The launcher uses the local Codex runtime if installed at the recorded path and otherwise uses Node on PATH. If it starts a new server, leave that window open and follow the printed address. Local play requires no package installation, account or key.

**For Discord, share only [Pop out](http://127.0.0.1:4187/#stage).** Keep one DM tab and one stage in the same browser profile. The player window receives pixels. The DM tab, its browser storage, the visual study, the files and the desktop are private. This is a local mirror with no remote player accounts.

## Player seats · each character's own view

Each party member can have their own screen at [/play](http://127.0.0.1:4187/play). It shows only what that character has seen or knows. The DM table sends the scene to the local server. The server builds each character's view and sends only that to their page. The full map, the log, hidden figures and other characters' knowledge never reach a seat. **Local only for now.** The server listens on this computer, and anyone at `/play` can pick any character. Remote players need invitations and sign-in first, and that is a later step.

**Two kinds of knowledge, set per character under Player seats in the DM sidebar:**

- **Layout** is what the character knows from outside play. In Mallow's words, "he knows X, Y, Z". The room shows as a dim outline with its name, but no furniture, figures or effects. **Knows whole floor plan** covers every room on the floor. Layouts are saved in `local/seats.sqlite` by character and room, so they survive restarts and new sessions. Undo does not reverse them. Click again to remove one.
- **Sees inside** means the character has seen the room's current contents. Opening a door or walking through a doorway adds a room only for characters who could actually see in, by line of sight through open doors and breaches. A character down the hall out of line learns nothing. You can also show or hide any room for one character by hand, and Undo reverses it. Hiding a room from a character lasts until they can see into it again. Close the door or use the shared conceal to keep it hidden. Concealing a room under Player visibility hides it from every seat.

**Rehearse it on one computer:**

1. Start CNS and open the table. Under **Player seats**, choose Avery and click **Open seat ↗**. Narrow that window to phone width. It opens in a close-up on Avery, and **Whole map** shows the floor.
2. Avery sees the hallway, its doors and Aki. Nothing hints at the rooms behind the doors.
3. Give Avery **Layout** for the Meeting room and Washroom. Their outlines appear in his window. Switch the seat's menu to Aki, and neither outline appears.
4. Restart CNS and reopen Avery's seat. The same two outlines are still there.
5. Click **Sees inside** on Records for Avery. Its shelves and lamps appear for him alone. Aki's view stays dark.
6. Walk Avery to the hallway square below the store room door and open it. Avery sees in. Aki, at the far end of the hall, does not. The hidden curse stays hidden until **Reveal Hollow**.

Every view draws people as **Pocket** figures, the same sprites as the Annex field study. Curses use the study creatures.

**Pause stage** and **Build** also pause every seat. A curse never gets a seat.

**What players can do from their seat.** The map fills the screen and follows your figure. **Near** zooms in. A status bar shows your Pocket portrait, HP and CE. Four tabs run along the bottom.

- **Map: drag your figure to plan a move.** A see-through copy of the figure follows your finger and leaves pixel footprints, with the distance in feet. Drag back to any earlier point and the route rewinds there. If your finger skips ahead, the shortest open way fills in. Routes cannot cut past wall corners, which matches the table's rules. Let go and the plan goes to the DM. **Every move waits for the DM.** The route shows in amber on the DM map and under **Player requests**, with **Approve** and **Decline**. The real figure stays put until the DM approves. Then it walks exactly that route, and a closed door on the way opens when the figure reaches it. A player can **Cancel** a waiting plan or drag a new one to replace it.
- **Act: tell the DM what you do.** The message appears under Player requests. **Rule…** selects that character and puts their words in the ruling box, so Local, Rule…, Codex and API work as usual. **Dismiss** passes on it. The player sees whether the DM is ruling on it or passed.
- **Dice: tap d4 to d100.** The server rolls, so a result cannot be edited on the player's device. Each roll appears under Player requests. The DM decides what it means.
- **Me: your own sheet.** HP, CE, AC, movement per Silver, tokens in combat, conditions, tool and held items. Players never see another character's sheet, and private notes never leave the table.

A request never changes the scene by itself. The DM table applies it, and Undo works as for any other action. See [the player screen overview](docs/player-seats/OVERVIEW.md) for what comes next.

## Try the library in two minutes

1. Click **Kōbe Annex ▾**, choose **New · West Library**, then **Open floor**. Click **Resume stage**. The players see the central gallery. You can see the rooms on both sides.
2. With Aki selected, click the lower left door, then **Open door**. Click the clear floor two squares left of the doorway. The shelf directly above that square has three books.
3. Click the shelf and **Take book**. Cancel once. Approve on the next try. Two books stay on the shelf and Aki carries the third. Reload to check the same scene.
4. Use **Throw** under the map and click the far side of the gallery in line with the door. You can aim at empty ground. Shift-click to aim at the ground under a figure. Approve, **Replay**, **Undo**, then **Redo**. A direct throw from the shelf takes one approval. A separate pickup and throw can each be undone.
5. Undo the throw. Walk beside the open doorway, select the door and choose **Wedge**. **Remove wedge** recovers the same item. Try returning a book to an adjacent shelf or switching off and carrying a lamp.

## Prepare a session

- **Build** pauses the player stage. **Done** leaves it paused. Check the DM map before clicking **Resume stage**. The same pause applies when opening a floor or save. Use **Pause stage** at any time to put up an intermission screen.
- **Empty floor** has the rehearsal figures and a clear interior. Choose **Draw room** and click two opposite corners of a clear rectangle on the main floor, at least 4 × 4 including walls. Give it a short name, floor and entrance side. A new room is concealed. In **Select a square**, click its floor and use **Edit room** to change the material or label location.
- Choose a brush, then click empty floor to furnish it. **Esc** returns to selection. Put doors on walls between open cells. **Restore floor** reverses a painted wall. Use **Undo** to reverse a larger edit.
- **Add figure** puts a party member or curse at the next clicked square. Set the stats, optional existing technique, appearance seed and visibility. **Edit** beside Figures adjusts a sheet, HP, CE, posture and private notes. Choose the figure in the dialog.
- **Prepare move** makes a reusable shortcut for one figure without playing it. For example, choose a figure target, a d20 check, prone on success and a motion. Alternatively set a damage die against AC. This supports common actions. A new technique with its own ongoing rules still needs an implementation.
- Click the floor name to **Save a named copy** before experimenting. Use a new name each time. The active session autosaves in IndexedDB on this computer, browser profile and port. Wait for **Saved** before closing the browser. Refresh restores the current session and up to 50 undo steps. Opening a named copy preserves the current table as an undo step. Named copies are local, and clearing site data removes them.
- Open the [Annex field test](http://127.0.0.1:4187/#field) to compare Pocket, Stride and Compass against Overhead and Spirit. **Show earlier styles** reveals three more. **Crowd** pauses on five neighboring students and one curse. **In combat** lets you compare a stance change with keeping the same look or switching styles. Click empty floor to walk or click staff or a curse to approach. **Replay** restores the guided sequence. This is a fully revealed visual sandbox. Run `node host/field.mjs` for [the private copy](local/Annex-private.html) with roster labels. Keep that file off player surfaces.
- Open [Platform 04](http://127.0.0.1:4187/#casting) from **Looks → Cast study** to inspect 15 procedural figures. See [the pixel guide and reference frames](CAST-ART.md) before changing the artwork. Click a figure to inspect it, or switch on **Whole cast** to compare motion. The three student techniques follow the Notion sheets. Costumes and other characters are visual experiments. Nothing is saved or sent to the stage.
- Open [Looks](http://127.0.0.1:4187/#styles) to compare pocket miniatures, spirits, hoods, chess, shōgi-inspired seals, silhouettes and masked dolls. Pick a preset or use the menu above each room. For either board-piece style, select a name and then a mark below the playback controls. Marks stay with each performer in this study and have no rules effect. **New pair** tries generated appearances on the same performers. **Swap rooms** switches their environments. The [earlier angles](http://127.0.0.1:4187/#perspectives) are still available. Click open floor in either view to redirect both actions. Use Grid to see the occupied square. In Turn, point to face a direction and click to freeze. These trials leave the live table unchanged.
- Compare the [lighting studies](http://127.0.0.1:4187/#visual-tests) at full size by clicking a preview. **Match framing** compares the same view under all three lights. Choose lighting on the live table separately. Lantern starts as a trial default. Timing experiments in Looks are isolated from live play.

## Run an unexpected action

Try “I trip Avery with a moving shadow.” Use **Rule…**, choose Avery, enter a note and a DC, then **Continue**. Under **Adjust ruling**, set posture to prone and optionally save the shortcut. Enter the player's actual roll. Only approval commits the preview. A failed check leaves the posture unchanged. A missed attack with a thrown object still sends it across the room.

**Rule…** also supports self, square or prop, and area. An area uses a square radius and one optional check. Review the listed visible figures, including allies and the actor. A blocked line from the center excludes a figure. Posture and push have mechanical effects. Free-text notes record the DM's decision without automatic modifiers. Use **Local** or Enter for phrase shortcuts. It does not parse a chain of arbitrary actions. Resolve separate steps in order.

## Table controls

Use **Close-up** to lock a 2× view around the active figure on both screens. **Full map** restores the building. **Punch** uses the adjacent selected opponent or lets you click a figure, wall or prop. A tool remains equipped. During exploration no token is spent. In combat a punch costs Silver. **Inspect** looks at a square without walking. **Throw** uses the last item taken or asks for a source, then a destination or figure. Use Surroundings to select a particular item. Bracing a closed door blocks opening until released.

## Optional AI testing

**Codex ↗** uses your local Codex CLI signed in with ChatGPT. It consumes Codex allowance and may take longer than the direct API. The server runs an ephemeral read-only request in a temporary directory with shell, web, apps and plugins disabled. It checks login, limits the reply to the ruling schema and never switches providers on failure. No API key required. The same scene projection and 25-attempt limit apply to both buttons.

Only for the separate **API ↗** button, set up API billing and a key.

Double-click **Enable AI.cmd** here and paste an OpenAI API key at the hidden prompt. This saves the key in plaintext in the ignored .env.local file. Keep that file private, including when copying the folder. Delete it to disable access. The server also accepts OPENAI_API_KEY from its environment, which takes precedence. No restart needed for file changes.

**Local** or Enter runs the free shortcuts. Unrecognized descriptions get a manual cue, with optional editable DC and condition. This path cannot interpret arbitrary mechanics. **API ↗** sends the description (including any DM guidance you type), visible figure names and combat stats, target and distances, and nearby available props to GPT-4.1 mini. Keep secrets out of that box. The server permits 25 attempts per run, one at a time, with no automatic retries. Hover the provider button after a request to see remaining attempts. Closing a pending request discards the reply and may still incur a charge.

Try “Pull the rug out from under Avery. It's loose and I only want to put them off balance.” Inspect the proposed reasoning, adjust the check and condition, type the player's roll and approve or cancel. A check uses a raw d20 against the suggested difficulty. A label records a condition without implementing automatic modifiers. Effects use existing animation parts. Throws move listed objects. Wall checks use the local grade rules. Described scenery is not automatically added to the building.

## Rehearse the building

1. Open **Player view** to check the hallway, then Escape. For Discord, share only **Pop out** from the same browser profile. That separate window gets the masked canvas as pixels. Keep one DM window open. No remote seats yet.
2. Aki starts selected. Click the floor to walk, select Avery to switch, or drag a figure onto another figure to share a square. Pick a stacked figure from the sidebar. Hover for distance and route. **DM place** lets you drag a figure onto open ground without paying or walking. Undo works on actions and reveals.
3. Select the amber door above the violet haze, then **Open door**. The store room appears on the stage. The curse remains hidden until **Reveal Hollow**. You can also reveal or conceal rooms manually. Opening a door or entering a room reveals the room until concealed again.
4. Walk into the hallway square just right of the loose rock beneath that door, lined up with the entrance. Choose **Roll initiative**, enter each natural d20 or roll locally. Ties need new entries. Previously concealed enemies revealed later join at the end. End fight returns to free exploration.
5. With a student beside the rock and the curse in sight, type “I pick up a rock and throw it at the curse.” Check the proposed attack, enter rolls or roll locally and approve. The object leaves its spot and lands near the target. Undo and try “the curse barely feels the rock” as part of the throw or “it phases through.” Try a book from an adjacent shelf. Click another actor in combat to change targets.
6. For the wall test, reset, move Aki one square up, select the concrete directly above him and click **Break wall**. A 17 against reinforced concrete suggests a viewing hole for his Grade 3 sheet. Compare Player view. Undo, choose **Breach** and walk through. A chip keeps both vision and movement blocked.

## Trial rules and boundaries

- The grid is five feet per cell. Diagonals cost one cell. Pathfinding avoids blocked corners. One Silver moves four squares plus Agility. **Speed** edits the base for this session. The existing token progression also applies. Exploration movement is free.
- A melee target can share a cell or be adjacent. For this test, each printed technique step adds three squares of reach beyond adjacency. A spot covers one cell. Knockback uses one square per step. These conversions and the wall thresholds are trial values for Mallow, not official Notion rules.
- A wall suggestion uses d20 + four times the grade index, starting at Grade 4 = 0. Add six for a lighter wall and two or five for prior chip or hole. At 16 it suggests a one-cell peek, at 23 a breach. The DM can choose the outcome directly. This does not automatically injure the attacker.
- **Local** has local phrase matching for nearby object throws, wall checks, strikes, shoves and a small set of effects. Suggested object reinforcement is one CE against curses. The DM can edit the draft. No automatic general physics, side inspection or chase preparation yet. The room reveal is shared across the party and persists. It is not individual sight simulation.
- Aki and Avery use the two encoded CTs. The typical tool and practice curse are rehearsal choices. The three floor plans use the same procedural renderer. The old shrine example exists only in regression tests and helper functions.

## Private checks

Run `node --test` for the regression suite and `node demo.mjs` privately for the guardian example. Never share the desktop, terminal, repository or DM controls with players.

[Architecture](ARCHITECTURE.md) · [Plan](PLAN.md) · [Decisions](DECISIONS.md) · [Rules ledger](SOURCES.md) · [Authoring](CONTRIBUTING.md)
Optional browser checks use Chrome and Playwright. Run `node qa/browser.mjs flow`, `node qa/browser.mjs prep`, `node qa/browser.mjs rules`, `node qa/browser.mjs pixels`, `node qa/browser.mjs angles` and `node qa/browser.mjs casting`. They use an isolated profile and an ephemeral local server. Screenshots go to the private, ignored local folder. No live model request is made.
