# CNS (Curses & Sorcerers) — Base Setup & Master Expansion Roadmap

This repository is the clean, zero-dependency (Node.js 24+ built-in `node:sqlite`) core of **CNS** — ready to run locally or deploy to a cloud container so you and your friends can play from anywhere without keeping your home PC online.

> **IMPORTANT SECURITY NOTE FOR PUBLIC REPOS & CLOUD HOSTING**
> - Right now `Mallow99/cns` is **public** and DM controls at `/` have **no password gate yet** (by design for localhost use). Before sharing a live public cloud URL with players or uploading private campaign sheets, **(1)** add a DM passcode/session gate (`CNS_DM_TOKEN` — listed as **P0** below) and **(2)** flip the GitHub repository to **Private** if you store private Notion notes or real campaign character sheets inside it.
> - While deploying without a persistent disk, `/app/local/seats.sqlite` resets on container restarts unless attached to a persistent volume (e.g. Render Disk mounted at `/app/local`) or paired with JSON campaign export/import.

---

## 1. Running Locally or Hosting in the Cloud

### Local (Zero External Packages Required)
Requires **Node.js >= 24** (`node:sqlite` built-in):
```bash
npm start
# DM tabletop:    http://127.0.0.1:4187/
# Player seats:   http://127.0.0.1:4187/play
```
Run the full unit test suite (including schema & privacy surface checks):
```bash
npm test
```

### Split Player Listener (Recommended for Remote Play)
Keep DM controls off the public URL by running the isolated player origin on a separate port behind Tailscale Funnel, Cloudflare Tunnel, or a reverse proxy:
```bash
CNS_PLAYER_PORT=4188 CNS_PLAYER_ORIGIN=https://your-player-url.example npm start
```

### Cloud Container Deployment (`Dockerfile` / `render.yaml`)
- Included `Dockerfile` (`node:24-slim`) and `render.yaml` Blueprint boot `node serve.mjs` bound to `0.0.0.0:$PORT` (default `4187`).
- Environment variables:
  - `PORT` (default `4187`)
  - `CNS_HOST` (defaults to `0.0.0.0` when `PORT` is set, else `127.0.0.1`)
  - `CNS_SEATS_FILE` (default `/app/local/seats.sqlite` in Docker)
  - Optional AI adjudication: `OPENAI_API_KEY` (or signed-in Codex CLI locally)

---

## 2. Currently Shipped Content & Systems (Up to Checkpoint 011)

- **Views & Lighting**: `3/4` overhead, `2.5D` tilted tabletop, `Angle` 360°-orbitable diorama (`Q`/`E`/`R`, right-drag, scroll zoom), Auto/High/Low graphics quality (`arena/quality.mjs`), ray-occluded live dynamic lighting & soft feathered inward window pools (`computeLightPolygon`), directional lamp contact shadows, cursed-energy ground auras, North compass dial, procedural Web Audio ambient music (`arena/music.mjs`), and laptop-first `/play` layout.
- **Venues (`arena/locations.mjs`) — 8 Procedural Types** (+ `annex`, `stacks`, `studio` starter floors):
  `terminal`, `clinic`, `school`, `warehouse`, `offices`, `inn`, `station`, `shrine`
- **Techniques (`content/techniques.mjs`) — 6 Validated Books**:
  `fire` (*Phlogiston*), `pitch` (*Black Pitch*), `volt` (*Arc Static*), `rend` (*Serrated Edge*), `resonance` (*Bell Toll*), `mist` (*Cold Shroud*)
- **Curse Bestiary (`content/curses.mjs`) — 8 Ready Presets**:
  `flyhead`, `hollow`, `gutter-wraith`, `iron-jaw`, `siren-bell`, `marrow-weaver`, `kiln-revenant`, `trench-sovereign`

---

## 3. Master Expansion Backlog (For Base & Future AI Passes)

### A. Big Curse Bestiary Backlog (+22 Curses, Grade 4 → Top Special)
Expand `content/curses.mjs` and pair larger bosses with `2×2` / `3×3` live footprint support:

#### Grade 4 & Grade 3 (Swarms, Scouts & Ambushers — `1×1`)
1. **Transit Leech** (*Grade 4, Thin*) — Clings to turnstiles/railings; drains `1 CE` on melee latch, halves target movement until shaken off. (`station`, `terminal`)
2. **Static Moth** (*Grade 4, Thin*) — Fluttering distraction swarm; extinguishes adjacent `lamp` objects on contact, darkening the room before allies strike. (`school`, `clinic`, `offices`)
3. **Mirror Mimic** (*Grade 3, Lean*) — Appears as a mundane reflection or duplicate props in bathrooms/lobbies; copies the target's physical attack die once. (`mall`, `inn`, `clinic`)
4. **Boiler Imp** (*Grade 3, Lean*, `fire`) — Hides inside pipes/crates; leaves burning soot (`1`-turn hazard) when dashed past. (`warehouse`, `offices`, `inn`)
5. **Chalk Whisperer** (*Grade 3, Steady*, `resonance`) — Clings near classroom doorways; forces a Mind check when crossing threshold or inflicts `Rattled`. (`school`, `library`)
6. **Flooded Kappa** (*Grade 3, Steady*, `mist`) — Excels on wet/flooded tiles (`station`, `terminal`, `baths`); pulls adjacent sorcerers prone into water.

#### Semi-Grade 2 & Grade 2 (Elites, Trappers & Tacticians — `1×1` / `2×2`)
7. **Needle Tailor** (*Semi-Grade 2, Steady*, `thread`) — Sews victims to adjacent walls/props so `step = 0` until the thread is torn. (`inn`, `mall`, `offices`)
8. **Chandelier Weaver** (*Semi-Grade 2, Deep*, `pitch`) — Drops from high ceilings into center rooms; strings tripwires across hallways. (`concert`, `atrium`, `shrine`)
9. **Asphalt Maw** (*Grade 2, `2×2`, Deep*) — Squat subterranean ambusher that surfaces through ground floors, turning `2×2` tiles into rubble/breach craters. (`garage`, `alley`, `warehouse`)
10. **Glass Surgeon** (*Grade 2, Deep*, `glass`) — Shrouds itself in flying scalpel shards around clinics/labs; gains bonus reactions on missed strikes. (`clinic`, `hospital`)
11. **Red-Line Conductor** (*Grade 2, Deep*, `volt`) — Patrols subway corridors; chains lightning between metal train cars and wet tiles. (`station`, `railyard`)
12. **Ash Hound Pack** (*Grade 2, Lean ×3*) — Coordinated tri-beast encounter that gains pack flanking (`+hit`) when two encircle one target. (`warehouse`, `shrine`, `alley`)

#### Semi-Grade 1 & Grade 1 (Heavy Spirits & Arena Controllers — `2×2`)
13. **Rusted Crane** (*Semi-Grade 1, `2×2`, Vast*, `gravity`) — Towering industrial torso constructed of girders and hooks; hurls cargo crates `4` squares and crushes walls cleanly. (`warehouse`, `container-yard`, `construction`)
14. **Belfry Choir** (*Semi-Grade 1, `2×2`, Vast*, `resonance`) — Multi-headed shrine congregation; stacks echoing debuffs each round an occupant remains inside its room. (`shrine`, `school`, `concert`)
15. **Substation Golem** (*Grade 1, `2×2`, Vast*, `volt`) — Absorbs ceiling lights across the floor to heal/charge CE; overloads when hit by grounded pitch/water. (`substation`, `garage`, `station`)
16. **Furnace Warden** (*Grade 1, `2×2`, Vast*, `fire`) — Armored kiln spirit whose aura heats closed rooms; breaking exterior windows vents its heat stack. (`warehouse`, `boiler`, `inn`)
17. **Archive Centipede** (*Grade 1, `2×2` / trailing segments, Deep*, `rend`) — Long armored curse that coils down 10-ft hallways, blocking corridors until segments are severed. (`offices`, `library`, `tunnel`)
18. **Pale Nurse** (*Grade 1, Deep*, `shadow`) — Silent hospital apparition; switches lights off cleanly as she enters rooms and drags incapacitated targets behind locked doors. (`hospital`, `clinic`)

#### Special Grade & Top Special (Disaster Bosses — `2×2` / `3×3`)
19. **Drowned Ferryman** (*Special Grade, `2×2`, Bottomless*, `mist`) — Floods low floors ankle-deep, summons tide walls along quay entrances, and isolates single targets in fog. (`terminal`, `aquarium`, `drain`)
20. **Iron Rail Wyrm** (*Special Grade, `3×3`, Bottomless*, `volt` + `rend`) — Monstrous subterranean serpent that breaches load-bearing walls on arrival and turns corridors into wrecked rubble tracks. (`station`, `railyard`, `tunnel`)
21. **Silk Sovereign** (*Special Grade, `2×2`, Bottomless*, `thread`) — Drapes entire multi-room floors in tensioned silk lattices; senses footsteps anywhere connected to her web. (`mall`, `theater`, `atrium`)
22. **Ash Monarch** (*Top Special, `3×3`, Bottomless*, `fire` + `domain`) — Floating cinder sovereign capable of unfolding a live volcanic Domain Expansion that overrides lighting, floors, and terrain rules until shattered or countered. (`shrine`, `heliport`, `atrium`)

---

### B. Big Places & Map Library Backlog (+16 Venues)
Expand `arena/locations.mjs` (`settings`, custom generators, exterior streets, & multi-floor links):

1. **Multi-Ward Hospital (`hospital`)** — Wider surgical bays, ICU observation glass windows (`t.window` inside interior walls!), pharmacy lockup, stairwell + elevator core (`stairs`), ambulance loading apron outside.
2. **Subterranean Parking Garage (`garage`)** — Concrete pillars (`wall` columns in open bays), parked car props (`car` obstacle/cover), ticket booth, ramp up/down, flickering fluorescent strip lighting.
3. **Neon Night-Market Alley (`alley`)** — Outdoor narrow cobblestone lane flanked by tiny ramen/pawn stalls, overhanging awnings, dumpsters, power poles, and rear service doors.
4. **Shipping Container Yard (`containers`)** — Open dockside yard with stacked steel cargo containers (`crate` / `container` cover mazes), floodlight towers, crane catwalk, and chain-link perimeter gates.
5. **Abandoned Shopping Mall (`mall`)** — Two-sided storefronts overlooking a central open concourse, shuttered security gates, food-court tables, escalator stairwell.
6. **Rail Yard & Train Cars (`railyard`)** — Long interior train carriage room templates (`6×22` segmented compartments with sliding vestibule doors!) parked alongside gravel tracks.
7. **Power Substation (`substation`)** — Transformer fenced bays, control room, insulated catwalks, high-voltage relay cabinets (interactive hazard switches).
8. **Hillside Construction Site (`construction`)** — Unfinished concrete slab, exposed rebar columns, open drop edges (`ledge` hazards), portable work lamps, material hoist.
9. **High-Rise Glass Atrium (`atrium`)** — Perimeter balconies overlooking a bright central lobby, planter beds, reception desk, twin stairwells, floor-to-ceiling curtain glass.
10. **Flooded Storm Drain (`drain`)** — Long barrel-vaulted concrete sluices, side maintenance catwalks, ankle-deep water floor material (`water`), iron sluice gates.
11. **Rooftop Heliport (`heliport`)** — Open windy tarmac deck (`pad` markings), HVAC mechanical penthouse sheds, stairwell bulkhead, outer parapet rails.
12. **Aquarium Viewing Tunnel (`aquarium`)** — Thick acrylic curved/glass corridor walls overlooking flooded tank chambers (`glass` walls that crack when breached!).
13. **Concert Hall & Backstage (`theater`)** — Auditorium seating rows, elevated stage, velvet wings, catwalk access, prop storage room, dressing rooms.
14. **Civic Museum Wing (`museum`)** — Display plinths (`pedestal` + fragile `glass` cases), sculpture rotunda, security office with camera blind spots, restoration lab.
15. **Suspension Bridge Span (`bridge`)** — Long high-stakes choke point (`8×36`), stranded vehicles, steel suspender cables, catwalk rungs, open water drop below.
16. **Old Cemetery & Stone Crypt (`crypt`)** — Lantern-lit gravel paths, mossy gravestone scatter (`cover`), wrought-iron gatehouse, sunken stairs leading to an underground burial vault.

#### New Floor Materials & Architectural Tiles Needed for Venues
- Floor materials in `render25d.mjs` & `render.mjs`: `water` (subtle animated ripple), `asphalt` (lane markings), `grass` (outer grounds), `gravel`, `tatami` (for shrines/inns).
- Tile types in `court.mjs` / `editor.mjs`: **Interior glass partitions** (`t.window` separating two indoor rooms, like ICU wards or security booths), **low cover half-walls / counters** (block movement cleanly without cutting LOS or hiding sprites), and **locked vs barricaded doors** (distinct visual key/lock badge).

---

### C. Big Techniques, Cursed Tools & Environmental Hazards Backlog

#### +12 New Technique Books (`content/techniques.mjs` schema)
1. **`shadow` (Tenumbra / Shadow Step)** — Pools darkness into `liquid` patches, teleports between dark tiles (`origin: 'patch'`), drags weapons into shadow storage.
2. **`thread` (Crimson Spool)** — Snare lines across tiles (`set`), immobilize movement (`hold`), detonate tensioned webs cleanly across room doors.
3. **`gravity` (Lead Anchor)** — Heavy `spot` slam areas, pull/push displacement, pin airborne/leaping targets prone.
4. **`glass` (Mirror Fracture)** — Shrapnel cones (`wave`), fragile decoy panes (`Wall` that shatters into hazard shards when struck), counter-reflect melee strikes.
5. **`bone` (Ossuary Lattice)** — Self-armor `Shell`, bone pike reach attacks (`range: 2`, `direct: true`), raised barrier spikes.
6. **`paper` (Talisman Flock)** — Recon/homing shikigami swarm (`range: 5`), sealing talismans on doors/walls, delayed blast traps.
7. **`salt` (Veil & Ward)** — Barrier-domain specialist; cleanses `ce-cloud` and `ce-trap`, bolsters ally defenses (`before` reactions), seals door thresholds against spirits.
8. **`cinder` (Chain Lash)** — Grapple whip (`origin: 'either'`), pulls enemy `1–2` squares closer, scorches target tile.
9. **`blood` (Crimson Pulse)** — High-risk piercing beams (`beam`), self-burnout recovery, hardening carapace counters.
10. **`kinetic` (Impulse Store)** — Stores incoming hit impact as reserve stacks, unleashes multiplied punch/push on next turn.
11. **`wind` (Gale Corridor)** — Straight-line corridor blasts, knocks targets back into walls for bonus collision impact, extinguishes lamps/fire.
12. **`void` (Pocket Rift)** — Short-range swap (`exchange` positions of two occupants), micro-portal doors bypassing 1-tile walls briefly.

#### Cursed Tools & Loot (`arena/objects.mjs`)
- Extend items beyond props (`lamp`, `book`, `rock`, `chair`) to equippable Cursed Tools (`weapon` bonuses, special cues, unique carry glow): **Twin Daggers**, **Reinforced Staff**, **Split-Edge Blade**, **Sealing Bell**, **Flashbang Charm**, **Healing Talisman**, **Heavy Cleaver**, **Riot Shield** (`+AC` while held).

#### Interactive Hazards & Destructible World State
- **Electrified puddles** (water tiles + `volt` deals extra shock).
- **Broken glass / caltrops / fire tiles** (persistent floor states visible on `/play` with `damage`/`hazard` metadata).
- **Power breaker box prop** (`interact` flips all room `lamp` objects off/on simultaneously — pairs amazingly with checkpoint 011's live ray-occluded lighting!).
- **Locked / security keycard doors** & **explosive barrels / transformers** in warehouses and stations.

---

### D. Core Engine, Cloud & Session Feature Backlog (Priority Order)

1. **P0 — Cloud DM Passcode Gate (`CNS_DM_TOKEN`)**:
   - Protect `/`, `/api/table/*`, `/api/knowledge`, `/api/ruling`, `/api/codex`, and `/content/curses.mjs` behind a simple cookie/token prompt when `CNS_DM_TOKEN` is set (mandatory before sharing a public cloud URL directly to players).
2. **P0 — JSON Campaign Export / Import & Quick Invite Copy**:
   - In `#sessions` modal: add **Export Campaign `.json`** & **Import Campaign `.json`** so Mallow can back up any Render/cloud session onto his laptop in 1 click even without a paid disk.
   - Add one-click **Copy Invite Link** + inline QR modal inside `#invite`.
3. **P1 — Multi-Square (`2×2` / `3×3`) Large Curses in Live Combat & 2.5D**:
   - Currently multi-square curses (`2×2`, `3×3`) only appear in `style-test.mjs`. Promote `size: 1 | 2 | 3` onto live actors across `court.mjs` (passability & multi-cell occupancy), `fight.mjs` (adjacency / reach / AoE), `render25d.mjs` (centered multi-tile sprite scaling + multi-tile shadows/auras), and `seats.mjs`.
4. **P1 — Multi-Floor Building Navigation (Working Stairs)**:
   - Linking ground floor ↔ 2nd floor ↔ basement (`stairs` tiles automatically offer a 1-click transition prompt to connected sibling floors in the same building).
5. **P1 — Player Event & Narration Feed in Laptop Drawer**:
   - Populate the empty lower space of the laptop right drawer (`#sheet`) with a clean player-safe event log (movement rulings, dice results, door openings, DM narration highlights — strictly filtered through `seatScene` privacy).
6. **P2 — Bespoke 3D/Pixel Curse Sprites & Cinema Meshes**:
   - Expand `arena/actors.mjs` (`platformArt`) and `arena/cinema/spatial.mjs` so different bestiary archetypes (winged flyhead, multi-headed bell, armored golem, serpentine wyrm) look visibly distinct instead of sharing 4 base beast silhouettes.
7. **P2 — Domain Expansion Mode (DM Toggle)**:
   - A theatrical floor override: animated domain barrier skybox, swirling ambient particles in High Quality, synchronized soundtrack swell in `arena/music.mjs`, and custom floor palette/rules modifier.
8. **P3 — Automated Encounter Generator & Read-Only Notion Sheet Importer**:
   - Button in DM Build panel: *"Populate venue encounters"* picking balanced curses from `content/curses.mjs` matching `map.setting` and party grade, plus optional read-only Notion parser for importing campaign PCs cleanly.

---

## 4. AI Builder & Handoff Protocol

When another model picks this repo up from GitHub:

1. **Read First**: Read [AGENTS.md](AGENTS.md), [CNS-NEXT.md](CNS-NEXT.md) (turn log & checkpoints), and [local/checkpoints/LATEST.md](local/checkpoints/LATEST.md) (or the latest checkpoint summary in `CNS-NEXT.md` if `local/` doesn't exist yet on a fresh clone).
2. **Baseline Checks After Every Edit**:
   ```bash
   npm test                        # runs node --test test/*.test.mjs (must pass 100%, including surface privacy test!)
   node arena/cinema/check.mjs     # 87 original frames deterministic match
   node qa/continuity.mjs          # multi-audience + reload continuity
   node qa/browser.mjs pixels      # DM/stage/pixel isolation checks
   ```
   If Chrome/Playwright/FFmpeg are installed on the machine, also run:
   ```bash
   node qa/preview-25d.mjs         # generates comparison/orbit/quality/laptop PNGs & tour video
   node builders/run.mjs neon      # checks 14 phone viewports (overflow === 0, height >= 44px)
   ```
3. **Strict Guardrails**:
   - Never expose DM-only routes, `content/curses.mjs`, or private handoff notes on player listeners (`host/invitations.mjs`) — `test/surface.test.mjs` enforces that zero forbidden campaign strings leak into player-served bundles.
   - Keep `arena/cinema/volume.mjs` untouched (or byte-identical for `tri/quad/box/dot/sprite/march`) so `arena/cinema/check.mjs` keeps passing.
   - Visually inspect generated PNGs before claiming UI/3D visual changes work.
