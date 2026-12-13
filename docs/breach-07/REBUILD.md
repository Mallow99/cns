# Reproduce The Breach 07

[Handoff](../../HANDOFF-BREACH-07.md) · [Shot guide](PROCESS.md) · [Snapshot hashes](baseline.json)

The supplied MP4s and HTML are the finished files. They already play without a server, campaign, packages, external artwork or credentials. The ZIP is a private, self-contained copy of the scene and its source. Extract it before opening links or running scripts. It omits the unrelated game, campaign data and development tools.

## Check a fresh copy

Run from the directory containing `HANDOFF-BREACH-07.md`. Use Node 24 or newer. The default check reads the files and compares SHA-256 hashes. The other modes build in a new `local/breach-07-*` directory. They leave the originals intact.

```powershell
node docs/breach-07/rebuild.mjs --check
node docs/breach-07/rebuild.mjs --html
node docs/breach-07/rebuild.mjs --full
```

- **Check** expects 18 matches. The manifest contains the 15 source and tooling files plus the three final outputs. Notes, the storyboard and frame extracts are outside that manifest, so later feedback can be recorded independently.
- **HTML** only needs Node. It copies the source and builds the player without installing dependencies.
- **Full** adds browser checks and both exports. It needs the Playwright Node package, installed Google Chrome and FFmpeg with libx264 and AAC available on PATH. The scripts first resolve Playwright locally, then try the Node runtime's installed package. If missing, run `npm install --no-save --package-lock=false playwright@1.62.1` from the extracted root. Chrome is launched with `channel: 'chrome'`. There is no dependency on the CNS server, live AI, Notion or Discord.

**Verification on 13 December 2026.** In an isolated directory the original 18 files matched, browser checks passed and all three rebuilt outputs matched the originals byte for byte. This used Windows, Node 24.22.3, Playwright 1.62.1, Chrome 158.0.8127.108 and FFmpeg 9.1. Different rendering engines, fonts, line endings and encoders can change hashes. A mismatch flags a difference to inspect. Keep the archived originals as the reference.

## Manual production commands

Use the fresh working folder printed by the HTML command above. The following commands regenerate the files in that directory. The QA and export scripts import the HTML builder, and the encoder replaces its target. Keep `--perspectives` on every command. Omitting it selects edition 03.

```powershell
node host/breach.mjs --perspectives
node qa/breach.mjs --perspectives
node qa/breach-export.mjs --perspectives
node qa/breach-export.mjs --perspectives --tower
```

The optional `node qa/breach-export.mjs --perspectives --shield` renders the alternate blocked outcome. It is separate from the two approved movies. Run the exports sequentially because each writes the same generated HTML.

The exporter opens the local page in headless Chrome, selects the correct view, computes the appropriate audio track once and renders each exact time with `jump(i / 60)`. It sends PNG frames to FFmpeg and pairs them with 44,100 Hz mono audio. The 640 × 360 canvas is doubled with nearest-neighbor sampling to 1280 × 720. Expected output is 990 frames, 60 fps, 16.50 seconds, H.264 CRF 15, yuv420p and AAC at a target of 160 kb/s. The last 30 frames hold the ending. Check either file with FFprobe if available.

```powershell
ffprobe -v error -show_entries stream=codec_name,nb_frames,width,height,avg_frame_rate,duration -of csv=p=0 CNS-Breach-07-Avery.mp4
```

## Source map

| File | Responsibility |
|---|---|
| [Builder](../../host/breach.mjs) · [Template](../../arena/breach/index.html) | Inlines cast data, renderer and ordered scripts into the standalone HTML. The `07` edition turns on split views, cinematic direction and the steady camera. The older comparison template is inactive. |
| [Actors](../../arena/actors.mjs) · [Cast](../../arena/breach/cast.js) | `fieldCast()` provides Avery and Medic. `pixels()`, the palette and `fieldSprite()` supply the shared Stride art. The curse uses pixel stamps and segmented joints. Preserve the builder's `const fieldInk` and `function fieldSprite(` extraction anchors. |
| [Base](../../arena/breach/base.js) · [Stage](../../arena/breach/stage.js) | Canvas drawing helpers, projective room camera, room furniture, board, character blocking, impact silhouettes, shield, waiting screen and unlocked street mock-up. |
| [Cuts](../../arena/breach/cuts.js) | Sets release, window exit, flight milestones, landing and hold. `distanceAt()` drives motion and `atWall()` supplies the event times for sound and debris. |
| [Film](../../arena/breach/film.js) | `actionTime()` maps screen time to the older pose clock. `shotCamera()` cuts the room. `filmCamera()` controls the orbit, street and crater. `body()`, `notice()` and `glass()` handle acting and glass. |
| [City](../../arena/breach/city.js) | Rasterizes projected façades, streets and roofs with perspective-correct textures and a depth buffer. `visible()`, `mapID`, `track()`, `burst()` and `crater()` handle occlusion and consequences. |
| [Perspectives](../../arena/breach/perspectives.js) | `edgePose()`, `edgeCamera()` and `brokenWindow()` keep the tower state continuous. `backwardLens()`, `skylineScars()` and `brace()` stage the private look back. |
| [Sound](../../arena/breach/sfx.js) · [Controls](../../arena/breach/controls.js) | Deterministic synthesis, branching, replay, seeks, speed, shield and unlock. The sound clock drives playback when enabled. |
| [Browser checks](../../qa/breach.mjs) · [Export](../../qa/breach-export.mjs) | Regression tests and frame-accurate rendering. The scripts share global scene functions through the generated page. Edit the source modules and regenerate. |

## Working measurements

Room positions are in metres in the rehearsal. The exterior has its own origin at the breached window. Do not confuse the room's x = 8 window with the city's x = 0 launch. Avery uses a nominal 1.76 m body, a 21-pixel reference height and 3.6 m storeys. Window bays average 1.8 m. The closer healer projects about 1.156 times Avery's scale at 1.50 s. Those measurements describe the shot and do not set tabletop movement rules.

| Exterior event | Frame from window | Movie frame | Exterior x in metres |
|---|---:|---:|---:|
| Window | 0 | 387 | 0 |
| First building entry | 9 | 396 | 24 |
| First exit | 40 | 427 | 40 |
| Second building entry | 54 | 441 | 68 |
| Foreground tower covers the lens | 74 | 461 | Camera cue only |
| Second exit | 96 | 483 | 85 |
| Landing | 126 | 513 | 120 |

For this rehearsal the height function is `0.78 + 58.32 × (1 − (x / 120)²)`. The camera uses a separate time curve, including the `90/126` adjustment for the longer sweep. Artwork and rubble are procedural. Timing inside walls is staged for readability. A general collision simulator would need separate implementation.

## Acceptance checks

- [ ] Watch both finished MP4s once, with sound, before inspecting individual frames. Contact flashes briefly at 6.10 seconds. Check the room layout, anticipation, clear impact, moment of absence and final quiet.
- [ ] In the [offline rehearsal](../../CNS-Breach-07.html), check **Sound**, play, pause and scrub. Space toggles playback and the arrow keys step at 1/60 second. **Contact** jumps to the ink drawing. **Orbit** selects Avery and turns off the shield.
- [ ] Compare the same timestamp in both views. Room frames and audio agree before 6.45 seconds. The tests sample frames on both sides of the split. The witness cut stays inside.
- [ ] Inspect the first gap against windows and rooftops. The current guard checks that the rendered figure's longer dimension stays between 6 and 17 native pixels during the wide flight. Test both wall interiors, both exits and full foreground occlusion. This build covered the whole frame for three frames.
- [ ] Select **Aftermath** in each view. Avery jumps to 9.65 s, Tower to 6.45 s. The button clears the shield. Check the three smoky breaches, Avery's planted hand, the curse’s horns during the rise, and unchanged healer position.
- [ ] Use **Before impact**, then turn on **Shield** and play. Both views stay in the intact room. Rewind and repeat. Check that no exterior sound or Avery hold leaks into this branch.
- [ ] On Avery’s unshielded path, confirm only **Unlock Avery** permits the sample street walk. The Tower view already shows the overhead fight. The single-file selector is a DM inspection tool. It cannot enforce player privacy on its own.

For a new scene, work in a separate folder or give its builder and exports distinct filenames. Update the camera, time cues, motion, audio and tests together. Keep the original hashes and files unchanged.
