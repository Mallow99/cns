# Beam Clash · Animation 01

[Watch the animation](../../CNS-Beam-Animation-01.mp4) · [Review offline](../../CNS-Beam-Animation-01.html) · [Previous animatic](../../CNS-Beam-Animatic-02.mp4)

Mallow’s three notes on Animatic 02 were abrupt camera changes, the second eye shot and the foreground during the turn. This is Mallow’s preferred sprite and editing reference. The tabletop’s Pocket experiment is separate from this movie’s Stride cast.

| At 24 fps | Direction in the new cut |
|---|---|
| 324–518 | One traveling view from just after impact until the mask close-up. The orbit finishes near 427. The view eases toward the curse as cyan advances. The previous isolated shots at 428, 454 and 511 are gone. |
| 519–576 | The mask fractures. Return to the same side of the street to show pink pushing back. |
| 577–609 | A separate right-facing drawing, with a moving gaze, reflected pressure, tightening eyelid, shifting fringe and sweat. The reversed screen direction follows the orbit. |
| 610–634 | The ground-level reaction shows lost footing. |
| 635–719 | Hold the wide, push into the final compression, then let the camera settle over the same crosswalk as the light clears. |
| 720–923 | The smaller curse stirs. The escort collapses, the prop vents, and the map returns. No combat state changes. |

The foreground now draws the signal, curb, rails, drains, roof surfaces and vents in world coordinates through the street camera. Building faces fade as the lens passes their cutaway. Look down the street at 15.3 s to judge the fastest part of the orbit.

Playback runs 38.5 seconds. Brief high-contrast flash at 13.33 s. The soundtrack and music-only mix use the same audio as Animatic 02. Left and right step frames. Use Orbit, Reversal and Eye to revisit the changes.

## Reproduction

Work from a copy of the folder containing arena. Use Node 24, @napi-rs/canvas 0.1.100, FFmpeg and FFprobe. Run `node arena/beam-animation-01/build.mjs`. This writes 924 native 400 × 225 frames under local/beam-animation-01, encodes 1600 × 900 at 24 fps and replaces the Animation 01 movie and offline HTML in that copy. The HTML embeds both video tracks. Edit review.html for player changes.

For a targeted check, run `node arena/beam-animation-01/film.mjs 324-518 577-609`. Once all 924 images exist, `node arena/beam-animation-01/build.mjs --encode-only` reuses the frame set. The runtime imports arena/actors.mjs and arena/beam-04/score.mjs. Keep the original versions of those dependencies available for reproducibility.
