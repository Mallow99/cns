# Beam Clash • Motion pass 02

[Watch the cut](../../CNS-Beam-Animatic-02.mp4) or [open the offline player](../../CNS-Beam-Animatic-02.html). The player embeds both mixes. Use Reversal to compare the shift in pressure. Left and right step one frame. The impact at 13.33 seconds includes a brief flash.

## Rebuild from the CNS workspace root

```powershell
node arena/beam-animatic-02/build.mjs
```

Requires Node with @napi-rs/canvas available locally or to the Node executable, plus ffmpeg and ffprobe on PATH. The script writes 924 numbered frames in local/beam-animatic-02 and replaces only the 02 exports in the root. Source is 400 × 225 with nearest-neighbor enlargement to 1600 × 900 at 24 fps. Total length is 38.5 s.

For a targeted redraw, run `node arena/beam-animatic-02/film.mjs 197-226 314-320`. With the full frame set already rendered, use `node arena/beam-animatic-02/build.mjs --encode-only` after targeted redraws, edits to mix.mjs or changes to review.html.

## Direction and timing

- Frames 0–172 use smoke, drifting debris and then debris drawing inward to establish the charge.
- 173–223 stage the rescue with Stride poses from arena/actors.mjs. Offset the player and escort around contact at 202. Keep the arm within the sprite. Sink into the first kneel before the closer shot.
- 300–319 show the two discharges and their approach. 320–703 hold contact for exactly 16 seconds. The orbit starts at 324. Retain one foreground signal as a depth cue.
- 477–509 move the collision toward the curse. Follow with the mask cracking, the counter and the escort losing ground. Compare the wide views around 21 and 27 s with sound muted.
- 704–923 release pressure. Preserve the pause in the score, the smaller living curse, steam, the dropped prop, the exhausted escort and the overhead view.

The original Board 04 score comes from ../beam-04/score.mjs. mix.mjs adds deterministic effects on a separate buffer and limits loud peaks in the combined mix. The standalone MP4 has effects. The player also embeds a second MP4 that copies the same encoded picture and uses only the original score. Keep the source template small by editing review.html here, then rebuilding.

