# CNS • Beam Clash • Storyboard 02

[Timed stills](../../CNS-Beam-02.mp4) · [Viewer](../../CNS-Beam-02.html) · [Sheet](../../CNS-Beam-02.png) · [First pass direction](../beam-01/README.md)

Mallow asked for the players farther back, larger beams, a stronger transformation, the rescuer already carrying the cursed tool, and a fix for the broken backs of sprites. His casting choice was “Use a different NPC design”.

This pass uses an unnamed NPC in a gold coat, with a teal bob and pale scarf. Everyone on that side starts five metres farther down the street. Keep the gold bands and cyan stripe visible on the tool. Panels 02 and 03 show the shell opening into a crown of twelve blades. Beams broaden toward contact. The score, timing and open ending carry forward for comparison. The five orbit panels still represent poses along the intended camera path.

The native canvas renderer retained the sprite offset during the shadow cleanup write. Resetting that transform before putImageData restores both sides. A build check compares every alpha sample against the intended sprite mask. Keep this change local to the storyboard. The shared atlas and Breach 07 are unchanged.

Run `node arena/beam-02/boards.mjs` from the CNS root with Node, @napi-rs/canvas and FFmpeg available. This regenerates only Beam 02 output and its own working files. The camera still needs intermediate poses and motion tests before the scene can be evaluated as animation.
