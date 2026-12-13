# Beam Clash 02 · Local reproduction

Start with [the handoff](../../HANDOFF-BEAM.md). The file CNS-Beam-Animatic-02-Handoff.zip contains a frozen copy of the reviewed cut, offline player, reference movies, Board 04 still sheet and timed boards, 23 native frames, source required to render 02, notes and SHA-256 checksums. Earlier movies are visual references. Their build projects remain in the main CNS workspace.

## Check a clean copy

Extract the ZIP to a new directory. Open CNS-Beam-Animatic-02.html directly to review the cut without a server, build tools, network access or login. The two sound mixes are embedded. The standalone MP4 plays music and effects. To check the archive with Node, run the following from the extracted root.

```powershell
node docs/beam-02/check.mjs
```

The check reads files and reports missing or modified items. A successful check verifies the members listed in the snapshot against their saved hashes. The manifest itself is excluded. Generated working files under local/ are ignored.

## Rebuild only in the extracted copy

The build writes the movie and HTML at the current root, replacing any existing copies with those names. Keep the original ZIP and main workspace unchanged. The recording machine used Node 24.22.3, @napi-rs/canvas 0.1.100 and FFmpeg/FFprobe 9.1 on Windows. These tools are external prerequisites. The renderer accepts the canvas package installed locally or beside Node. FFmpeg and FFprobe must be on PATH. Rendering uses no AI service.

```powershell
node arena/beam-animatic-02/build.mjs
node docs/beam-02/check.mjs --frames
```

The second command compares the 23 freshly rendered PNGs with the saved reference frames. The build also checks 924 video frames and 38.5 seconds on both tracks. Different encoder or canvas versions may produce different bytes. Compare the extracted baseline visually if a tool version changes.

## Where to make a future change

| File or function | Role |
|---|---|
| [film.mjs](../../arena/beam-animatic-02/film.mjs) · draw, shots, ids, paint | The frame clock selects a storyboard ID. Check paint first for exceptions. For example, 477–510 uses the street even though the ID is 19. Frames 511–518 fall through to the collision insert. |
| world, P, camera, foreground, signal | The street projection and orbit. P is scoped inside world. The signal currently uses a separate screen-space interpolation. |
| stare, strain with i equal to 31 | First eye drawing and second reaction. The latter copies the canvas, flips it and draws it at 840 × 459 before cropping. |
| front, pressure, approach | Collision travel along the street, pressure changes and the last six frames before impact. |
| rescue, lead, after, [actors.mjs](../../arena/actors.mjs) | Character posing and shared sprites. Preserve the fieldInk and fieldSprite source boundaries used by the loader. Avoid global sprite changes for a single cut. |
| [score.mjs](../../arena/beam-04/score.mjs), [mix.mjs](../../arena/beam-animatic-02/mix.mjs) | The original score and separate procedural effects. Each is timed from the 24 fps clock. |
| [build.mjs](../../arena/beam-animatic-02/build.mjs), [review.html](../../arena/beam-animatic-02/review.html) | Frame rendering, encoding, validation and player template. Edit the template rather than the large generated HTML. |

Once a full frame set exists in the extracted copy, use `node arena/beam-animatic-02/film.mjs 510-519 577-609` for a targeted redraw. Then use `node arena/beam-animatic-02/build.mjs --encode-only` to rebuild the exports. For a new pass in the main project, duplicate the source directory and change the source path, working directory, output base name and viewer labels together before running it.
