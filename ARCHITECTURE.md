# CNS Engine | design before implementation

**Private design for Mallow • 11 December 2026**  
The DM prepares locations worth mapping and runs them live. Exploration, an ambush and combat all use the same positions, objects and damage. No dialogue subsystem. Prepare expensive set pieces ahead of time, including routes, civilians, vehicles, moving hazards and attention goals for a future chase. Keep the runtime open to unexpected player choices.

## Building revision • current design

A cell address is row × width + column. Grid encounters use two axes, including for targeting, patches, knockback and pathfinding. Numeric Line positions remain only for legacy rules exercises. Five feet per square is provisional. One Silver buys 4 + Agility squares by default, editable for the session. Exploration is free. Orthogonal and diagonal steps each cost one square. Solid corners cannot be cut. Occupants can share a cell. Only the moved figure changes coordinates. Explicit DM placement bypasses movement costs.

Use a furnished floor plan with door state, material damage, props and hidden actors. The DM sees all rooms. Reveal rooms as players enter or open a door, support a limited peek and explicit DM overrides. A hidden curse needs its own release. Render a second masked canvas locally and mirror only its pixels to a same-device spectator. Never send full scene state to the stage. Online seats will require authenticated host-side projection.

## Foundations checkpoint

- The local DM browser owns this rehearsal. The server serves an explicit list of modules on loopback and handles optional model drafts. The private campaign desk is separate. The longer-term design below includes work that has yet to ship.
- `arena/plans.mjs` holds dimensions, room bounds, materials, labels, entrances, objects, lights and spawns. The court builds per-cell data. Editor operations run on a copy. Coordinates always use that floor's width. The old Line helpers remain for regression coverage.
- `arena/objects.mjs` distinguishes an item's stable uid from its current source slot id. A shelf owns book records. Taking or throwing consumes a source slot or a shelf entry. A carried item follows the carrier. A wedge references the item's uid. Removing an item recomputes floor collision independently of shelf quantity.
- `arena/review.mjs` resolves a copy with player dice. The controller verifies the source scene before approval and drops canceled model replies. `arena/session.mjs` owns snapshots, revisions, undo, redo and IndexedDB. Playback samples a stored action and its before state against the resulting scene. The log is private. This local journal has no cross-device locking, migrations or external backup.
- `arena/projection.mjs` filters current and prior frames separately before rendering. Motions with concealed endpoints, origins, actors, targets or path cells are suppressed. A separate canvas supplies pixels to the player window. Build mode and floor switching pause the output. This arrangement assumes one trusted DM browser and does not authenticate other clients.

## Boundaries and stack

Use Node 24 ES modules, structured-cloneable data, native tests and a browser Canvas 2D client. This keeps local startup to one command. Reuse the tested token, attack, technique and proposal code, local dice editor and undo. Retire the illustrated renderer, portrait UI, camera cuts and old comparison lab. The supplied prototype is the reference for projection, procedural drawing, action language and timing. Its provisional grade math, tile-to-step formula and Claude-specific bridge are examples only.

| Layer | Responsibility | Never needs |
| --- | --- | --- |
| content | Reviewed mechanical tables and versioned technique definitions | Student folders or hidden text |
| core | Validate, resolve typed commands on a copy, emit events and unresolved questions | Browser, AI, file or network access |
| host | Own sheets, scene, history, private agents, turn windows, approvals and per-seat projection | Client-side trust |
| arena | Rehearse using a safe fixture, collect input, draw events, mirror the visible stage | A campaign dump, private notes or API keys |
| future adapters | Local SQLite journal and saves, session transport, optional model and Discord | Authority to change an outcome |

Phase 1 is a local sandbox. Only the training fixture runs in the browser. The private host runs separately in Node. Later the same reducer runs exclusively on Mallow's host, including hidden effects. Replace the sandbox adapter with a connection to that host before loading any real private campaign. No build step or live Notion dependency.

## State and resolution

- A definition has a stable ID and revision. A sheet has a display name, team, rolled pool, Manip index, Agility and Mind tiers, race flags, traits, learned grants and equipment. An appearance is a separate set of body parameters. Keep unresolved rolls as pending values and refuse to create a live stat block until allocated. Derive caps, dice, initiative, AC, DC and movement from tables. Zero CE is a value. Absence of a CE pool is a separate capability.
- A scene indexes actors by ID. It owns turn order, round, active actor, props, links, spent uses, timers, prompts and an event list. Campaign state adds room IDs, clock, learned moves and facts each seat may know. Split definition, encounter instance and display handle so a duplicate NPC needs no new code.
- A technique grants moves. A move specifies token and CE cost, Heavy/once gate, reaction window, target selector and origin, range, test, grade-indexed dice, ordered effect operations and a visual recipe. The initial operations drain resources, place or change material, hold, scale incoming damage and clear tagged props. A reserve stores amounts with independent expiry. Effects are typed data. Labels do not execute. A new rule can add a reusable operation and tests. Unknown operations require a manual ruling and have no automatic effect.
- Extend with triggers at declaration, before roll, on contact, after damage, movement through a spot, start/end turn, round and scene exit. Each listener has source, owner, target, predicate, cost, priority, use limit and expiration. Queue triggered actions with parent IDs, prohibit repeated use of the same trigger on its own event, bound depth and send unresolved conflicts to the DM. Store additive damage, doubled dice and fixed riders separately.
- Declare → validate ownership, costs, range and timing → offer interrupts → request dice → simulate → review a diff → approve once → publish visible events. A gold challenge reserves both actions against the same snapshot so a lethal first result cannot erase the return hit. Silver normally reacts to a miss, with explicit triggers for passing and kit exceptions. A changed target invalidates dependent rolls. Until that queue exists the DM supplies reaction facts and answers focus, passing and Brink prompts.
- Journal the command, definition revision, dice and adjudications alongside a pre-action snapshot and random seed. Commit atomically with the expected revision. Reject stale or duplicate approvals. Undo restores the snapshot and invalidates drafts. Replay consumes the saved events without paying costs, calling a model or drawing new dice. Later save migrations work on a copy with rollback. 

## Projection and drawing

Future rooms retain XYZ, exits, material and object identities. Side inspection must read the same shelves and contents. Long-range views use the same positions and cover.

Use the prototype's overhead raster technique. Draw seeded stone, grass, gate and lamps once, then mutable props, shadows, limbs, crowns, effects, health and labels. Rotate each local offset by the angle to the target. A profile selects palette, size, hair lobes, tie, scarf, limb spread and optional creature features. Equipment and grafts attach to the same moving anchors. Use integer pixels, nearest-neighbor enlargement and no portrait assets. The DM may change a seed or parameter without rebuilding a sprite.

For each event sample elapsed time, never frame count. Wind up, release along a line or curve, hold at contact, then recoil and settle. Combine a travel mode with colored impact primitives and scale. A miss aims past a sidestep. A confirmed Flash gets a short freeze and branching dark/red arcs. Resolve prop position and damage at the contact beat. A procedural fallback can stage a novel effect as a pulse plus particles. Pause, skip and reduced motion change presentation only. New descriptions can reuse the same visual vocabulary immediately.

## Hard cases from the eight shareable sheets

| Kit | How it fits and what must survive a turn |
| --- | --- |
| Red Ruin | Bind a capacity-limited iron instance to a specific spot on an object or limb. A miss leaves loose iron. Track pulses per link separately from contested wound depth. Guard changes the contest, removal stops further pulses, Rupture consumes a link. Rust Touch is direct with a Flash rider. |
| Miasma | A moving volume detects creation, entry and turn start for all occupants. Separate obscured sight from dose filters, mask cracking, breath and mouth capability. Limit contests per target per turn, accumulate fear through five stages, collapse to stage two, decay on clean turns. Wind and tagged clears can disperse the volume. |
| Beast Graft | Four attachment slots plus exceptional overflow. Recompute movement, armor, die and reactions from parts. Capacity and grouped upkeep differ from full-form cost. Different-beast combinations can request a DM hybrid ruling. Keep flat claw damage outside the Flash multiplier. |
| Tool Manipulation | Link bond history to actual tool instances. Track hovering position, recall, Intercept and Wavering drops. Remote strikes use this sheet's grade-by-tier die and carried effect. The broom grants flight, wind displacement and a path attack including allies. Loss of flight returns to ground. |
| Poltergeist and New Shadow Style | Allocate a conserved fragment pool by mass and moving parts, contest held objects, assign orders and integrity. Breakage disables occupants, a barricade absorbs before overflow. Keep the planted stance's once-per-round counter distinct from its paid intercept. |
| Black Pitch | An owned patch supplies an alternate origin. Liquid capacity, stickiness, CE detection, holds, hardening at distance or depletion, remelting and single-hit break thresholds live on the material. Shell modifies one incoming attempt. |
| Bloodhound | A per-hunter relationship tracks trail, mark, sight, range, paid pursuit and consecutive Rage turns. Restrict reaction targets, trigger Mind checks and queue forced actions. Only the entitled observer gets through-wall information. |
| Phlogiston | Drain what the target actually has. Count only enemy losses as expiring Fuel. Spend oldest first with a personal minimum. Resolve each Backburn occupant, including allies, and clear eligible lingering effects on the spot. Backdraft is a banked response. |

**Tools and Flash.** A normal strike combines the current punch and tier die. Delivery decides direct contact independently of reach. Thrown and remotely sent items cannot Flash. A remote table can override the normal dice. Model special items via hit modifiers, replacement dice, per-target tier, delayed ticks, capped storage, unhealable damage, charges, return paths, granted actions or a linked pool that temporarily changes capabilities. The first natural threat requires a second hit with bonuses. Later Zone threats skip confirmation. Refund once, reset burnout and count quiet owner turns. Track the separate five-turn awakening window independently.

**Sin.** An empty grant list coexists with partial restriction. Shift the rolled CE pool down, raise punch and AC, retain ordinary Agility, barriers and tools. No automatic upgrade to complete restriction. See decision 1 for the ambiguous Flash rule. No final numbers until the reroll.

**Lloyd.** Model a bond between two independent actors. The soul link persists regardless of CE or form. A danger cue, provocation or plea can open a private decision. The agent may refuse. A trial intervention spends its own bank and redirects a pending strike to its AC and HP. Partial and full are presentation states, never player control. No shared pool, compulsory upkeep or automatic rescue. No privileged actions are granted to the ward. No hidden event is projected. Mallow may explicitly release an observation. The trial policy and numbers have no campaign authority.

## Players, AI and information flow

Start with a separate screen-share window. Production seats will pair via short-lived invitations over an authenticated connection, with reconnect snapshots filtered for that seat. Bind identity on the host. Accept only intent and requested rolls for that actor and challenge ID. Validate totals, sides, advantage pairs, scope and revision. Support Discord entry and local random rolls on request. Show natural and adjusted results separately. DM overrides are recorded. A bot can import a roll later without becoming required.

Default deny everything. Construct new objects from permitted primitive fields. Public handles are unrelated to storage IDs. Project visibility separately for board, action cues, logs and seat sheet. Never distribute private definitions, proposals, source links, backstories, triggers or raw errors, including in assets, browser storage, replays or spectator traffic. Hidden reactions only become observable through explicitly approved output. Test by comparing output with and without secret actors and injecting sentinel strings into every private path. Keep the repository and saves on Mallow's side.

Local shortcuts and all dice resolve offline. The explicit Codex and API paths use arena/advice.mjs to project visible figures and reachable items. The loopback POST route in host/referee.mjs filters fields, bounds input and output, and validates a strict schema. The hosted function and host/plan.mjs are replaceable provider adapters. Codex requires a ChatGPT login and uses stdin with an isolated ephemeral working directory. No automatic provider failover. The direct API requires a separate key. It uses GPT-4.1 mini, store false, a timeout, one in-flight request, no retry and 25 attempts per process. Only the DM's typed description leaves as free text. Never send Notion, session history or hidden figures. The browser maps proposals to existing editable commands or requests clarification. A raw d20 maneuver check is a trial DM ruling. Failure cancels push and condition. The signed-off state changes only on approval. A response after cancellation is discarded. Future work includes cached templates, relevant shareable rule excerpts, context selection and a spend meter.