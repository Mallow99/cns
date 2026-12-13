# CNS • Beam Clash 04 • Final storyboard pass

[Timed boards](../../CNS-Beam-04.mp4) · [Offline viewer](../../CNS-Beam-04.html) · [Reading sheet](../../CNS-Beam-04.png) · [Prior pass](../beam-03/README.md)

Mallow said “My issue with pushing them out of the way is the way the arm extends, it looks weird, thats really all”. He asked to use the duration of the Yuta and Ryu clash, speed up the music, give it a brief lull after the break and let it rise again to signal the end. This pass is ready for review. It does not replace the approved Breach 07 or change campaign state.

## Playback and timing

The [supplied YouTube clip](https://youtu.be/JQchHJ8o3Ps?t=6) was reviewed visually during reduced-speed playback. Its opening exchange goes from the held eyes into first contact at roughly 6–7 s. The last push washes out around 22–23 s. That gives an estimate of 16 s, including the time on faces. The reference influenced timing. All art, characters, locations, camera positions and audio are from the CNS test.

| Frames at 24 fps | Direction |
|---|---|
| 173–221 | Warn, plant, shove, release. The shoulder moves with the torso. Two segments of 16 and 15 drawing pixels rotate at a fixed length. The off hand retains the tool. |
| 300–319 | Staggered releases. Keep the original music cue. |
| 320–703 | The clash lasts 384 frames. Five orbit drawings lead into close reactions, the mask fracture, reflected light, loss of footing and final compression. |
| 704–727 | Beams break. The low impact and a held tone bridge the one-second lull. |
| 728–923 | The opening theme returns in longer phrases. A smaller curse stirs. The escort falls to both knees. The final chord carries onto the street. |

The viewer jumps to the warning, lead-in to contact and last push. The arrows still step between drawings. Playback uses the embedded audio clock, including when muted. The original chiptune ramps linearly from 144 to 186 BPM across 44 beats in 16 seconds. The closing phrase uses a slower pulse with a growing arrangement. The score and effects share one track.

Run `node arena/beam-04/boards.mjs` from the workspace root with Node, @napi-rs/canvas and FFmpeg. The 34 still panels total 924 frames or 38.5 seconds. Intermediate PNG filenames refer to drawing IDs, not playback order. Continuous motion is outside this storyboard pass.
