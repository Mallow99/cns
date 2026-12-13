# CNS foundations and solo playtest roadmap

Local copy of the [planning draft](https://chatgpt.com/space/page_5ade3af1cb6c81918eb0f157b730acac) read 13 December 2026. No comment threads were returned. The remote study embed is omitted here. See [the current decisions](../FULL-SYSTEM.md) for later updates. Local table links require the CNS server.

CNS is a digital tabletop for Mallow’s live Discord sessions. Mallow wants the session to go “only better, not differently.” Players can still invent a use for a curse technique, and Mallow decides the outcome even if the map cannot show it yet.

Build a roadmap with one testable change at a time. Mallow should be able to check each step alone and run the first integrated playtest as both DM and player on one computer.

# In scope

- Check what works at the DM table, what only works in a demonstration, and what still needs testing.

- Order the work by what each step needs. Give each item a short example and a way to tell whether it worked.

- **Use two local views.** Mallow takes an action from the player window, handles any ruling in the DM window, then checks what the player sees. He can run the whole test without recruiting anyone.

- **Give each player their character’s perspective.** When the party splits, each player sees only what their character can witness. Mallow compared this to an MMO. The other players never inherit Avery’s camera. Seeing where he landed is separate from being able to act. Mallow can ask Avery to wait while he handles the tower.

- **Give each character a personal knowledge journal.** Players can revisit facts about places, people and discoveries across sessions. Mallow controls what goes into each journal. Knowing a fact about a place does not automatically reveal its layout.

- **Prioritize what players see and feel.** Mallow wants it to feel “magical when it comes time for the players to interact with it.” A rough DM interface is acceptable if the session keeps moving. Judge the result from the player view at Discord size.

- Keep Stride as the starting point for people. Mallow disliked the figures in the quick street sketch. Check proportions, distances and distinct poses in the actual player view before settling the art.

- Plan for deliberate movement. A player should be able to drag a figure around a hazard or through it, even when both paths end on the same square.

- **Let the DM control the pace of exploration.** Players can walk around open areas. Mallow needs to focus on one interaction at a time without tracking several changes to the scene at once.

- Test how objects change as people use them. Taking one book from a shelf of three should leave two books and a solid shelf.

- **Mallow directs and performs the session.** He decides what NPCs say and do, rules on unexpected actions and controls reveals. Keep private information off player screens.

- **Presentation is optional.** Mallow can speak on Discord, show a line on screen or trigger a prepared scene. For a planned arrival, the group gets out of the car on the street and play resumes from those positions.

- **Prepared events play through by default.** A player who wants to intervene must call out “pause” immediately. Mallow judges whether the call came in time and whether the character could intervene. A late call misses that opportunity.

- **Give the DM quick pause and rewind.** If the player called in time but Mallow stopped playback late, he can return to the moment of the call. Keep earlier events intact, resolve the intervention and continue from the result.

- **Allow improvised outcomes.** A player might punch a wall so it collapses onto an opponent, then run away. The DM decides what falls, what happens to the opponent and which paths remain open. A named move cannot cover every use of a technique.

- **Consider everything physically relevant. Mallow makes the ruling.** If a fighter passes through an unseen apartment, the DM should be able to consider the floor, walls, people and objects along the path. Keep hidden information private and show only the approved consequences.

- **Keep the session moving.** When a fighter enters an unplanned building, Mallow needs a usable interior immediately. The next action must be possible without waiting for generation or asking the DM to prepare the room during play.

- **Keep CNS as the test case.** Special grade fights expose the hardest problems. Mallow mentioned Call of Cthulhu and Cyberpunk RED as possible alternatives if this proves impractical. No change of system is planned.

# What works today

The [Discord stage](http://127.0.0.1:4187/#stage) displays the map and has no player controls. The [DM table](http://127.0.0.1:4187/) accepts a drag, then chooses a route to the destination. The [field test](http://127.0.0.1:4187/#field) shows Stride with all rooms visible. These findings come from the code and existing tests. A test across both roles is still needed.

The field test stages a conversation with a speech bubble. The live wall tool supports interior walls only. Approving a live action commits its effects before playback. Pausing the stage hides the action while it continues. The planned rewind needs to restore the situation at the intervention point, including effects the DM has already approved.

The three floor plans and their furniture placements are hand authored. CNS draws them locally. Only one floor is active, and switching floors replaces the scene and cast. The stage shares a single camera and reveal state. Generating new buildings during a fight has not been demonstrated.

The DM table saves sessions in the browser using IndexedDB (`arena/session.mjs`). `ARCHITECTURE.md` lists SQLite as future work. The current session journal does not provide a backend database for character knowledge.

# First solo playtest · Separate DM and player perspectives

**Goal.** Reveal one room to Avery while keeping the others concealed. Player movement comes next.

**What this needs.** Both windows use the same scene. Track what each character knows about the layout separately from what the DM reveals during play. A floor plan can show Avery room outlines while the contents remain hidden. Keep DM controls and private details off his screen. The shared Discord stage and the field study alone cannot verify this.

**Remember what each character knows.** Mallow wants to say “he knows X, Y, Z” once. Let the DM record and revise prior knowledge for selected rooms or entire floors. Store it in a backend database by character and location across sessions. Avery’s knowledge never automatically becomes another character’s knowledge.

**Proposed order.** First check the two views with an unfamiliar character. Then test saved knowledge before revealing a furnished room. Before testing saved knowledge, give each character, building, floor and room a stable identity so the backend can restore the right facts. A local SQLite database could support the solo test.

- [ ] **Open both views.** On one computer, open the DM table and Avery’s view of the same hallway. Place Avery in the hall facing three closed doors.

- [ ] **Check the DM view.** Confirm all three rooms and their furnishings are visible.

- [ ] **Without a floor plan.** Start with Avery unfamiliar with the building. He sees the hallway and its doors. Check that no outline, label or shading gives away the size or shape of any room beyond them.

- [ ] **Select rooms.** Give Avery the office and bathroom layouts. Check that the laboratory’s size and shape stay hidden.

- [ ] **Switch characters.** Use the same player window to view the hallway as someone unfamiliar with the building. Neither room outline should appear.

- [ ] **Reopen the session.** Restart CNS and return as Avery. Confirm the same two outlines appear without reentering his knowledge. The laboratory stays hidden.

- [ ] **Grant a floor plan.** Give Avery the whole floor layout. All three outlines should appear. Furniture, occupants and DM controls stay hidden.

- [ ] **Reveal one room.** From the DM window, reveal the middle room to Avery. Confirm its furnishings appear in his window and match the DM view.

- [ ] **Check what stayed hidden.** The two other interiors remain concealed from Avery. The DM still sees all three rooms. Avery has not moved.

# Second solo playtest · Player movement

**Free exploration.** Dragging Avery in the player window previews the route while he stays in place. In an open area, releasing the figure starts the walk along the traced path without a confirmation click. Both windows show the walk. The journal follows later.

**Closed doors require DM approval.** When the player releases a route through a closed door, the DM immediately gets a pop-up. Avery stays at his starting position and the room stays concealed. Accepting the request starts Avery moving along the traced route. He opens the door when he reaches it.

**What needs to change.** The DM table passes the destination square to the movement rules in `arena/panel.mjs`. In `arena/court.mjs`, the rules choose a path to that square. To distinguish two routes to the same door, the player view must keep the path the player traces and the movement rules must check that path.

**Proposed solo checks.** Use the first test’s two views. Before initiative, put a visible puddle in an open hallway with space to walk around it.

- [ ] **Preview the route.** Trace a path around the puddle and keep holding the figure. Check that the player can see the path and Avery’s position stays unchanged in both windows.

- [ ] **Release to walk.** Release on an open square in the hallway. Check that Avery starts walking immediately and follows the detour in both windows.

- [ ] **Walk through the puddle.** Repeat from the same starting point and cross the puddle on purpose. Confirm the route changes even though the destination stays the same.

- [ ] **Check the rest of the scene.** Both views agree on Avery’s position. Other figures stay put and the room behind the closed door stays concealed.

- [ ] **Request entry.** Start 30 feet from the closed office door. Trace a route around the puddle and through the door. Release and leave the DM prompt unanswered. Confirm both windows still show Avery 30 feet away. The door stays closed and Avery sees nothing new.

- [ ] **Approve the request.** Accept in the DM window. Check both views as Avery follows the detour and opens the door only when he reaches it.

## Proposed follow-up · Walking and running through a doorway

**Mallow’s example.** Avery intends to enter the office. He can express that intent without seeing or selecting a square inside a hidden room. The DM still approves before Avery moves. Opening the door may let either character notice the other before Avery crosses the threshold.

**Pace affects how soon Avery can stop.** Mallow suggested that a walk might give Avery time to see the curse and stop outside. Running lets him cover more ground in one move, but “he can run straight into the curse.” The player’s intent and Avery’s ability to stop can differ.

**The DM rules on the encounter.** Consider what each character can perceive, the distance between them and whether either has time to act. A nearby curse might get an attack of opportunity even if Avery stops. Opening the door alone never settles that ruling.

**Try after the basic door test works.** Use the same starting square, door and intent to enter. Keep the curse hidden from the player until the DM reveals it. Test one change at a time.

- [ ] **Walk with the curse across the room.** Let Avery notice the curse and stop at the threshold. Check that both views agree on where he stopped.

- [ ] **Walk with the curse just inside.** Change only the curse’s position. Test whether the DM can resolve a possible reaction while Avery is still outside.

- [ ] **Run with the curse just inside.** Change only Avery’s pace. Play out a ruling where he cannot stop in time. Keep the curse in place and resolve contact before any remaining movement.

- [ ] **Continue from those positions.** If combat starts, check that neither figure moves when initiative begins and the door stays open.

# Personal knowledge journal

**Dependency.** Use the same character identities and backend database as the map. Keep journal entries separate from map reveals and private DM notes.

**Proposed solo checks**

- [ ] **Record a fact.** In the DM window, give Avery the entry “The fifth floor is a research facility.” Leave the floor plan hidden.

- [ ] **Read as Avery.** Find the entry in his journal. Confirm the fifth floor’s layout is still hidden.

- [ ] **Switch characters.** Open another character’s journal in the same player window. Avery’s entry should be absent.

- [ ] **Return next session.** Restart CNS and reopen Avery’s journal. Confirm the entry is still there without the DM entering it again.

# Special grade playtest proposal

A hit sends one fighter through an office, across a street and into a shop Mallow never prepared. An ally stays behind. What happens in the office must still make sense if the party returns.

**Proposed approach.** Keep one continuous map. Prepare nearby floors, walls, obstacles and occupants ahead of the action. Track height where it affects contact or visibility. Preserve everything the DM has established, including damage. Draw the detailed view where the action is.

**Proposed test.** Pick an unplanned shop, skip the animation and take cover behind the counter immediately. Launch again beyond the prepared area, then return to the ally. Check positions, damage, hidden rooms and undo. On both screens measure the longest stall and the delay until the next action works. No timings have been verified.

# Art direction by scene

**Fit the art to the scene.** Keep each person recognizable as the view changes. Stride is the starting point for the figures. Use the same positions, damage and landmarks across views.

- **Inside a building.** Close overhead combat lets players judge spacing, cover and routes.

- **Across the city.** A wider view establishes height, distance and the relation between buildings. Figures shrink with the environment.

- **During a cinematic.** Dynamic 2.5D angles and poses show the action from the side. Hold briefly on the result, then return to the overhead view where play resumes.

**Proposed player test.** Follow one route beside a five-storey building. After the DM approves a partial collapse, show the fall and the remaining cover. Check whether the player can still see their figure, tell which floor they occupy and choose a valid route. A camera change should never expose a hidden room or alter a chosen path.

## Tower sequence · visual study

**Mallow’s example.** The climb has drained the party’s cursed energy and forced them to rely on their healer. The wounded boss consumes a cursed object, changes into a more humanoid form and closes on the strongest student or the teacher. A special grade punch sends the target out through the top floor and down through several buildings.

**Proposed sequence**

1. **Overhead combat.** Hold the actual top floor long enough to read the distance between the boss, the healer and the potential target.

2. **Side view.** Lower the camera as the curse consumes the object. Show its new posture and a natural cue about who it might attack. Give Mallow a discreet way to pause before contact.

3. **Impact and pullback.** If Avery is launched, his camera follows him through the window. His figure shrinks with the city. Players in the tower see only the part of the launch their characters can witness, then stay with the fight.

4. **Landing and wait.** Avery sees where he lands. His screen then goes black and reads “Please wait for DM readiness.” The tower group keeps its own view and continues playing. If a shield prevents the launch, everyone present stays in the tower.

**Earlier storyboard, for reference only.** Mallow liked the backgrounds. He rejected the repeated poses, incorrect city scale and lack of a real combat view. In the wide shot the figure measured about 16 pixels against 6 pixels per floor. The old frames below show the narrative idea only.

[Earlier visual study omitted from the offline copy.]

**After impact.** Avery “gets to see where he’s at” and “may need to wait until I’m ready to interact with him.” When able to act, he can improvise a return on foot, launch back up or try something else. Incapacitation is possible. If a teacher is launched, their fate can stay private. Mallow decides the outcome.

**Avery waits for the DM.** The landing and tower fight happen at the same time. The black screen keeps Avery from studying a frozen frame, exploring the area or planning a route on the map while Mallow resolves the tower. Mallow unlocks Avery’s view when he is ready to pick up at the landing.

**Proposed solo checks.** Use the DM window and one player window on the same computer.

- [ ] **Wait.** Watch the landing as Avery. Once the waiting message appears, try to inspect the map, draw a route and move. The screen stays black behind the message. Check in the DM window that Avery stays where he landed.

- [ ] **Unlock.** Release Avery from the DM window. His overhead view opens at the landing. No input from the wait takes effect. If he can act, try a new move.

**Proposed visibility check.** Repeat the incident with the player window set to a student in the tower. Confirm the tower fight can continue while Avery waits. Check that no camera move, label, path or replay reveals the landing to the student in the tower.

**Test the timing.** In one run a player calls “pause” just before impact. Mallow stops just after it, rewinds to the call and rules that the shield works. The transformation stands. The teacher stays in the tower, the window is intact and the technique costs apply once. In a second run the first call comes after impact. The hit stands. Replaying either result must not spend anything twice.

# Open questions

- How far beyond a planned location must the map be ready for an unexpected move?

- Should everyone else wait while the DM handles one interaction? Mallow leans toward pausing other players’ movement and interactions until he finishes. This is still tentative.

- How does the DM decide which areas are open for movement?

- Revisit after the doorway trials. How much farther can Avery run in one move, and when should his pace limit his ability to stop? Exact distances and reaction rules remain open.

- Where do remote players and spoken NPC cues belong in the roadmap?

# Deferred

The linked building encounter and car pursuit stay paused until Mallow decides the foundations are ready.


