# CNS cinematic kit · start here

For a fresh chat on Astra Medium, start with the [short scripting guide](FAST-START.md). It includes editable examples and a fast motion preview.

[Moves and shots](MOVES.md) covers the reusable character and camera libraries. [Sets & props](SETS.md) covers building environments, drawing and reusing assets, and the [future tabletop connection](../../CNS-HANDOFF/FULL-SYSTEM.md#environment-creation-is-a-priority).

**For original scenes, start with [CNS Cinema](../../CNS-Cinema.html), the [authoring guide](AUTHORING.md) and the [visual handbook](DIRECTION.md).** The local [cns-cinema skill](skill/cns-cinema/SKILL.md) packages the same workflow. The examples include a fresh-context [rooftop scene](scenes/roof-call.json), a [platform clash](scenes/last-train.json) and a [curse comparison](scenes/curse-study.json). Rebuild the offline studio with `node arena/cinema/package-studio.mjs`. The sections below cover the earlier JS recipes and the approved film adapter.

Read [Mallow’s project instructions](../../AGENTS.md). Work from the CNS STUFF root. This is a local authoring kit for a fresh chat. It has no access to a live session. The [casting room](../../CNS-Casting-Room.html) contains a DM rehearsal and can reveal both characters. Keep it private.

## First five minutes

1. Look at the [Watcher board](../../local/cinema/beam-watcher/board.png) and the [approved Beam 04](../../CNS-Beam-Animation-04.mp4). Inspect the rescue, the extreme eye insert and the city orbit. The full movies have brief high-contrast flashes. The [Avery](../../CNS-Breach-07-Avery.mp4) and [tower](../../CNS-Breach-07-Tower.mp4) versions of The Breach show how one event looks to two witnesses.
2. Open the casting room, stop on Contact and alternate Avery and Watcher. The selected actor changes on the same frame. Check the opening, orbit and last overhead in [Watcher’s full rehearsal](../../local/cinema/beam-watcher/preview.mp4). Watcher uses private field-study slot 5, a trial appearance. The protected role can also use Aki via the command line.
3. Copy [starter.mjs](starter.mjs) under a new short name in this folder. Keep the same exports. Replace the rescue with the requested blocking, give the key frames descriptive labels in `boards`, and run the storyboard command with your new file stem. Draw and review a short motion test across the hardest transition. A still sheet cannot establish timing.

Run from the repository root with Node 24 and @napi-rs/canvas available. The original environment uses 0.1.100. FFmpeg is used for the movies and preview audio.

```powershell
node arena/cinema/render.mjs starter watcher --board
node arena/cinema/render.mjs starter watcher
node arena/cinema/render.mjs beam watcher --board
node arena/cinema/render.mjs beam watcher
node arena/cinema/build.mjs
node arena/cinema/check.mjs
node --test
```

Outputs go to `local/cinema/<recipe>-<actor>/board.png`, numbered native PNGs and `preview.mp4`. Repeating the same recipe and name replaces its rehearsal. The casting room builder writes `CNS-Casting-Room.html` in the root. Its rescue works offline. Its full-film links expect the approved Avery movie and the rendered Watcher take in their existing locations. Media is ignored by Git.

## What Mallow chose

> “for cutscenes its okay if we fudge placement a bit”

> “what if it wasnt avery but watcher?”

Mallow wants small staging cheats and spontaneous recasting. Keep the approved outcome and everyone else's board positions intact. Let a character's pose or screen mark shift a little when a shot reads better. Keep player agency with the DM. A generic pose cannot decide that someone took damage or lost a turn.

| Part | How to use it |
|---|---|
| [Cast](cast.mjs) | Bind a role to a look once. Add a slot from fieldCast or pass a complete look to the drawing function. Keep role names out of choreography. The gold escort's scarf, prop, bespoke inserts and collapse are specific to that design. Swapping the escort requires reviewing those drawings. |
| [Drawing](stage.mjs) | Make a 400 × 225 stage. Call begin(frame). Draw the backdrop, people sorted by depth, foreground and effects. person takes the look, foot x and y, scale, facing in radians, stride, guard and tilt. It resets the atlas transform before masking. lead uses 1 for run, 3 for braking and 2 for braced. Its optional last argument samples a pose on the source clock. The warning glyphs currently cover “OUT OF THE WAY!” only. |
| [Shot](rescue.mjs) | One continuous shot. Watch the near and far planes and the hand-off in draw order at contact. The same drawing accepts a custom subject or witness through the art argument. Preserve the original sprite arm. |
| [Lens](camera.mjs) | track interpolates frame-keyed channels. orbit takes progress 0–1 and an optional angle and elevation profile. Use lens to project every world point, including nearby roofs, and use the returned scale for sprites. The deep district is in [city.mjs](../beam-animation-04/city.mjs) and the persistent effects in [wreckage.mjs](../beam-animation-04/wreckage.mjs). |
| [Timing and seats](director.mjs) | Sample frames from elapsed time. Pause, seek, resume, cancel before settlement, or skip. Natural completion and skip apply the same isolated result once. See [cues](cues.mjs) for a blocked path, a hidden participant and the separate 60 fps Breach clip selection. The two Breach movies are fixed. There is no live broadcast or authority to modify a save. |
| [Film adapter](beam.mjs) | For this specific legacy movie only. It loads trusted local Beam 04 drawing code and replaces its writer, projection and rescue in memory. It relies on the original source structure. Keep the original immutable and write new recipes directly against the kit. |
| [Export](render.mjs) | A recipe exports length in frames, fps and createTake(createCanvas, id) returning a frame sampler. Optional boards lists pairs of frame and label. Optional soundtrack(dir) writes mixed.pcm at 44.1 kHz, mono signed 16-bit little-endian. New recipes without it render silently. |

### A new shot can start this small

Use this inside the starter's frame callback once you have chosen the cast. Import look from cast.mjs and track from camera.mjs. The same action accepts different actors.

```js
brush.begin(frame)
brush.street()
const [x, y] = track([[0, 316, 183], [36, 177, 183], [44, 164, 183]], frame)
const stride = frame < 44 ? Math.sin(Math.floor(frame / 2) * 0.86) : 0
brush.person(look(protectedId), x, y, 5.25, Math.PI, stride)
return canvas
```

For an orbit, sample `const shot = orbit((frame - first) / (last - first))` and `const project = lens(shot)`. Use `const [x,y,k] = project(worldX,worldZ,height)`. The Beam district uses `k * 0.085` as the standing sprite scale. Specify the camera center and lens distance for a different set. Check scale at both ends and the side crossing.

## Review before calling it done

- Use compact Stride sprites in wide and medium shots, including hands, run, shove, kneel and aim. Pocket belongs on the board. Reserve high detail for a true extreme close-up. Animation 02's halfway redraw was rejected.
- In Beam 04 the rescue runs from frames 135–221 at 24 fps. The shout enters at 173, contact is 201, and the kneel begins at 212. The camera eases through the shout. Keep the medic in the same world position. The escort owns the eye insert.
- Both beams meet at 320. The 164° orbit covers 324–427. Contact continues through 703. Let the city rotate in depth, with foreground objects briefly crossing the lens. Make the impact fast and the consequences legible. Speed up a launched actor independently of the camera.
- Establish the silhouette before bright effects. Leave blast tracks, cars, cracks and exhaustion in the last wide. Check the sequence muted, then check the rising score, release at 704, brief lull and closing rise. Match the event's own rhythm when making a different scene.
- Breach 07 shares the first 6.45 seconds. Only Avery sees the flight and landing before the DM hold. The tower stays with the curse and returns overhead. The [process](../../docs/breach-07/PROCESS.md) covers staging.
- Use the automated checks and inspect poses, cut boundaries and playback yourself. The visual check pins all 87 Avery rescue PNGs and checks that the recast changes the right shots. The saved opening PNGs differ slightly around the folded curse from the current original renderer. The approved movie remains the reference.

## Limits of the rehearsal

The trial street uses a horizontal approach, five-cell displacement and a two-cell placement toggle. These are test values. The wall stops the rehearsal for a ruling. Other figures may share a cell. An incomplete view withholds the entire rescue from the simulated seat. The local DM file still contains the cast. Live interruptions, authorized seat delivery, persistent costs, arbitrary layouts and automated generation of new story beats are separate work. Use the [system guide](../../CNS-HANDOFF/FULL-SYSTEM.md) before touching them.
