# Beam Clash · Animation 03 · City preview

[Full scene](../../CNS-Beam-Animation-03.mp4) · [4.33 s orbit](../../CNS-Beam-Animation-03-Orbit.mp4) · [Review player](../../CNS-Beam-Animation-03.html) · [Preferred original](../../CNS-Beam-Animation-01.mp4)

Mallow said “I like the kneeling and the close-up sprite work, and I like when we get to the actual close-up. That's when we get more detail.” He also said “It's more when you try and do that weird in-between detail that I really stopped liking it.” Animation 01 is the reference for this distinction. Animation 02 is a rejected experiment. This new pass is for review.

## What to compare

- **Run-up, 5.63–9.25 seconds.** The reaction and entry use one continuous street composition. Keep the actors at the same scale through frames 172 and 173. A gentle pullback creates space before the escort enters. The medic takes a step and stays visible instead of jumping across the frame. The original shout and sprite contact timing remain in place.
- **Kneel, aim and tight inserts.** Frames 222–313, 519–550, 577–634 and 742–886 use the same native drawings as Animation 01. No intermediate character redraws or extra reaction shot. Both original audio mixes are retained.
- **Orbit, 13.50–17.83 seconds.** The 104-frame clip starts at 324 and ends at 427. The actor, beam and camera code is from 01. The new set in city.mjs uses the same projection, with depth-tested blocks, an intersection, stepped shops, lights, a lower district, a passing elevated train and the three parked cars. The wide and overhead views share that set. Close side shots keep the original stylized backdrop. The map is local cinematic scenery, with no connection to live tabletop state.

## Rebuild

In a copy of the directory containing arena, run `node arena/beam-animation-03/build.mjs`. Use Node 24, @napi-rs/canvas 0.1.100, FFmpeg and FFprobe. The script replaces the three Animation 03 exports in that copy. The renderer uses the shared actors and Board 04 score. To redraw a small section after a full build, use `node arena/beam-animation-03/film.mjs 135-221 324-427`, then `node arena/beam-animation-03/build.mjs --encode-only`.

The full cut is 38.5 seconds at 24 fps. Brief flashes occur near 13.33 and 29.33 seconds. Use the player’s Run-up or Orbit controls and arrow keys to inspect the transitions.
