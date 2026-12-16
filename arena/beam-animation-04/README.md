# Beam Clash · Animation 04

[Full movie](../../CNS-Beam-Animation-04.mp4) · [Review offline](../../CNS-Beam-Animation-04.html) · [Orbit](../../CNS-Beam-Animation-04-Orbit.mp4) · [Previous cut](../../CNS-Beam-Animation-03.mp4)

Mallow requested a final pass on the curse transformation, damage along both beams, and the nearby cars being blown away. This version builds on the city and camera of 03. Keep the 01 sprite treatment for the kneel and aim. The 02 character redesign is a rejected experiment.

## Review

- Frames 44–134 show the wounded form bracing, visible seams splitting and the shell falling away in pieces. The crown opens in stages. The center brightens after the silhouette becomes readable.
- From frame 314 both paths tear up the road. The marks widen into broken edges and a central crater. Dust, loose chunks and reflected color fade to a scorched channel.
- At 322, 326 and 340, pressure lifts each vehicle in turn. Their arcs, roll, bounce, sparks and final positions are sampled from the frame clock. The blank spaces and broken lane markings at the end should line up with their original parking spots.
- Animation 03's native frames 135–313, 519–550, 577–634 and 742–886 and the music stem matched exactly. The mixed track adds shell breaks, road noise and vehicle impacts. The review player also contains the unchanged music-only version. Brief impact flashes near 13.33 and 29.33 seconds.

## Reproduce

From a copy of the directory containing arena, run `node arena/beam-animation-04/build.mjs` with Node 24, @napi-rs/canvas, FFmpeg and FFprobe available. This replaces the 04 movie, orbit clip and HTML in that copy. The 38.5-second full scene has 924 frames. The 104-frame orbit uses frames 324–427. For targeted checks after a full build, run `node arena/beam-animation-04/film.mjs 44-134 314-319 324-518` and then `node arena/beam-animation-04/build.mjs --encode-only`.

The shared street projection and depth buffer live in city.mjs. The car poses, road texture and debris live in wreckage.mjs. The curse drawings are in film.mjs. These are scripted visual effects, with no changes to campaign data or the playable table.
