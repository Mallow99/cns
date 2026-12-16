# Beam Clash · Animation 02

[Movie](../../CNS-Beam-Animation-02.mp4) · [Offline player](../../CNS-Beam-Animation-02.html) · [Previous animation](../../CNS-Beam-Animation-01.mp4)

Mallow asked for one concentrated fix before considering reusable systems. This pass focuses on physical performance. Mallow called this a regression and preferred Animation 01. Keep this pass for comparison only. The collapse of both streams is a staging choice. It determines no live result.

## Watch in order

| Seconds | Frames, inclusive | What to check |
|---|---|---|
| 1.83–5.63 | 44–134 | The wounded curse lowers itself onto its forelimbs. Stress lines cross the shell before the new form opens. |
| 7.21–9.25 | 173–221 | Avery turns to the shout. The escort plants, makes shoulder contact and releases. Avery catches a foot and falls toward the near curb. The arms are native Stride poses. |
| 9.25–10.75 | 222–257 | The close drawing takes over for the escort. Check the teal fringe, gold coat, scarf and body weight against the previous wide. |
| 13.33–18.00 | 320–431 | Impact and orbit keep the beam endpoints on the street. |
| 18.00–19.46 | 432–466 | The pressure reaches the storefront. Both players duck, the escort gives ground, and the windows break. The lens stays on the same side of the action. |
| 19.46–25.42 | 467–609 | Cyan gains ground, the mask cracks, pink counters, and the eye tracks the change. |
| 25.42–26.46 | 610–634 | The low detail shows the sole skidding, digging a groove and loading against broken pavement. |
| 28.50–29.33 | 684–703 | Both sources weaken. The beams retract into a shrinking point before the flash. This is the last part of the 16-second clash. |
| 29.33–38.50 | 704–923 | The curse folds in, shrinks and stirs. The exhausted escort drops the steaming prop and sinks to both knees. Broken windows and street damage remain. The final overhead is still a movie frame. |

The original score is identical to Animation 01. Additional glass, skid and energy sounds are in mix.mjs. Music only is available in the player. Brief flashes at 13.33 and 29.33 seconds.

## Rebuild

In a copy of the directory containing arena, use Node 24 with @napi-rs/canvas 0.1.100 and FFmpeg and FFprobe on PATH. Run `node arena/beam-animation-02/build.mjs` to render 924 native 400 × 225 images under local/beam-animation-02 and export 1600 × 900 at 24 fps. This replaces the Animation 02 MP4 and HTML in that copy. No network service is required.

For a small redraw, use `node arena/beam-animation-02/film.mjs 195-221 432-466 610-634 813-860`. Once all images exist, run `node arena/beam-animation-02/build.mjs --encode-only`. The actor source and score live in arena/actors.mjs and arena/beam-04/score.mjs. Keep the template review.html separate from the generated offline player.
