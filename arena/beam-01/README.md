# CNS • Beam Clash 01

[Timed boards](../../CNS-Beam-01.mp4) · [Reading sheet](../../CNS-Beam-01.png) · [Local viewer](../../CNS-Beam-01.html)

Mallow asked for “a proper orbit” and “a storyboard first”. This pass is for judging compositions and pacing. The 20 drawings hold still. No game state, combat rules or outcomes are implemented.

## Direction

Mallow's setup puts a curse in a collapsed building. It forms around a charge. The trapped players see it coming. A rescuer runs up, pushes the front player clear, drops to one knee and counters through a cursed tool. The attacks meet in the street.

For this pass the existing Aki, Avery and Medic sprites stand in for the group. The red scarf, arcade location, curse design, chiptune, reaction insert, duration and unresolved return to the table are proposals. The shove moves Avery toward the near curb. Aki slides toward the right edge of the original overhead view. The DM decides what happens next.

## Visual reference

I sampled [the supplied clip](https://youtu.be/JQchHJ8o3Ps) directly in the browser. Approximate visual notes only. The video connector requires a file. No footage or reference audio is in the deliverables.

- 0–6 s. The held gaze gives the release weight. Board 08 pauses for the decision after the rescue.
- 7–10 s. A diagonal wide makes the people tiny. Bright fragments spread well outside the beam axis. Boards 11–12 switch from ink to the full street.
- 10–14 s. Alternating close-ups bring the two sides back into focus. Boards 17–19 bring stray colors across each subject before filling the frame.
- 1 min 09–12 s. A reaction gives way to a beam that dominates the frame. Keep that scale contrast for the next pass.

The continuous camera move is a CNS proposal. Boards 12–16 sample azimuths of −24°, −58°, −92°, −132° and −188° from one projected street. The camera crosses behind the curse. The crossing and the broken arcade establish which side is which. Preserve that reversal on boards 17 and 18. The last overhead panel resets to the original board orientation. Board 14 switches to the curse’s dorsal plates. Future motion needs the intermediate turning poses and a continuity pass on foreground geometry and the return to the board.

## Rebuild

From the project root, run `node arena/beam-01/boards.mjs` with Node, @napi-rs/canvas and FFmpeg on PATH. This regenerates the three Beam 01 deliverables and working files under local/beam-01. The renderer imports the same Stride drawing function as Breach 07. The frame order in the exported files follows the notes array. Intermediate PNG names follow drawing IDs.

The score uses triangle, pulse and noise voices at 144 BPM. The first discharge, answer and four-frame contact start at frames 300, 310 and 320. The 640-frame export runs at 24 fps. In the viewer, click a thumbnail to pause there. Space toggles play. The arrows step between drawings. The score switch leaves the timeline intact.
