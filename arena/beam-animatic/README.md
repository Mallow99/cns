# CNS • Beam Clash • Animatic 01

[Watch](../../CNS-Beam-Animatic-01.mp4) · [Offline review](../../CNS-Beam-Animatic-01.html) · [Approved boards](../beam-04/README.md)

Mallow said “I think we should just keep the arm push to pure sprite instead of what it is right now.” That supersedes the two-segment arm described in Board 04. The shove uses the Stride poses from actors.mjs with no extra arm or hand drawn over the push. The escort steps closer and Avery moves toward the near curb. The carry prop and scarf are separate sprite details.

This is the motion review pass. The projected street turns through 164 degrees over frames 324–427. The beams, debris, city lights, charge, reaction inserts and aftermath have procedural motion. Sprite poses still change in steps. In particular, the turn behind the curse, the switch to the kneeling pose and the fall onto both knees are rough animation keys. The last overhead view is a movie frame. No game state or combat rule is attached.

The original Board 04 score and cut timings are preserved. The reviewer embeds the video and runs offline. Buttons jump to the warning, discharge, orbit and ending. Left and right step frames. Space plays or pauses. Contact includes a brief high-contrast image at 13.33 seconds.

Run `node arena/beam-animatic/build.mjs` at the project root using Node 24, @napi-rs/canvas, FFmpeg and FFprobe. The renderer writes 924 native 400 × 225 PNGs under local/beam-animatic. It generates the same PCM from arena/beam-04/score.mjs and encodes 1600 × 900 with nearest-neighbor scaling. For a patch, render a range with `node arena/beam-animatic/film.mjs 173-221`, then `node arena/beam-animatic/build.mjs --encode-only` once all frames exist. No source edits to Breach 07 or the four storyboard passes are needed.
