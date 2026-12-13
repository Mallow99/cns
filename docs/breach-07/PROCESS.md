# How we made The Breach 07

[Start here](../../HANDOFF-BREACH-07.md) · [Avery](../../CNS-Breach-07-Avery.mp4) · [Tower](../../CNS-Breach-07-Tower.mp4) · [Rebuild](REBUILD.md)

The finished cuts are the visual reference. [Mallow’s storyboard](storyboard.png) records the earlier composition. It explains the two endings, but its placeholder outfits, cast count and landing surface changed in production. Match the movies when they differ.

## Direction in Mallow’s words

| Mallow’s wording | What it meant for this scene |
|---|---|
| “we can just use teh side pov of the sprites like pokemon sprites” | Reuse CNS's own compact Stride proportions and profile. The camera angle changes while the face, hair and clothing remain recognizable. |
| “taller, taller then the sorcerers atleast” | The transformed curse stands above both students. Check an equal-depth view before judging height. |
| “lean forward as if it was about to start to run, before it shoots forward in a snap motion” | A small weight shift, then immediate contact. No running cycle across the gap. |
| “PERFECT refrence for what I mean by an orbiting camera.” | The [motion reference](https://tenor.com/view/99mob-psycho-gif-17969812) informed the sweep. A near façade briefly hides everything. The original CNS geometry creates the parallax. |
| “we just speed up his velocity” | Set the trajectory and lens path separately. A shot can hold still while something crosses it quickly. |
| “it still doesnt feel custceney” | Cut to reaction, contact, empty space, an exterior wide, street level and silence. Give each shot a purpose before tuning speed. |
| “a seperate version for the other players where we can see the curse standing at the point of the building that was broken” | Stay with the witnesses. Preserve the curse’s new position throughout the lift back to the board. |
| “Whatever you think looks natural with these sprites.” | The builder chose to brace Avery on one hand. His ability to stand is still a DM decision. |

## How to stage a new scene in this style

1. **Block the room and decide who sees what.** Draw a floor plan first. Put actors, obstacles, props, openings and shadows in the same coordinates. Write down which event causes the audience to split and where everyone must be when play resumes. Here Avery starts at (3, 0), the healer at (−0.86, 2), the curse at (−3, 0) and the window at x = 8. The healer is nearer the room camera. Her boots sit lower and she projects slightly larger.
2. **Establish identity at sprite size.** Use the [original cast](../../arena/actors.mjs) and `fieldSprite` with `Stride`. Avery has an ivory crop, teal trim, a dark coat and hand wraps. The healer uses the `Medic` entry with a dark part and pale coat. Reuse the curse's horned mask, exposed red core and crimson streamers through the change. Frame the whole figure before cutting in. Keep the 640 × 360 image crisp at 2× output.
3. **Draw the important poses before connecting them.** Start with injured, reaching, swallowing, unfolding, still, leaning, striking and following through. Give the target a response. Avery blinks and starts a guard too late. For contact and flight, keep the original head and draw bent knees, jacket, shoulders, hands and boots around it. For the reverse view, use a rear head and plant his hip and supporting hand. Rotating a standing sprite alone made him look weightless.
4. **Cut the room at normal speed.** Let stillness tell the viewer where to look. Frame the new silhouette, cut to the reaction, return to the full gap, then compress the dash. At impact invert an original ink silhouette, return to a folded body and hold on the extended fist after Avery leaves. Avoid hiding the contact pose behind a particle cloud. No camera shake or rolling horizon.
5. **Build the exterior with depth.** Model the near tower, the two struck buildings, street and skyline as separate geometry. Project textured faces through a depth buffer. Test both sides of each wall. The sprite and trail disappear inside solid structures, a fading wake stays outside, chips and glass follow, and smoke hangs around. Reapply the foreground tower over the effects during its pass. The camera travels on its own clock. The falling body is deliberately hard to track in the widest view.
6. **Stage the consequences.** A locked street camera and parked cars give the impact scale. Cut through the dust to overhead and remove the rumble. A reverse wide shows the three damaged buildings. From behind Avery the nearest one correctly hides the others. For the other players, keep the lens in the room. Animate six footfalls, hold the broken edge, then move the same camera to overhead as the wall recedes and labels fade in.
7. **Write the sound to the edit.** The score uses deterministic synthesis, a sparse chord, a pulse on the reaction, a short quiet gap before the lunge, a low hit, glass and a passing rush. The branch point changes the listener's location. Avery hears the impacts and then a brief silence before grit settles. Tower witnesses hear wind and steps on glass. Match the sound to scene time when seeking, switching or slowing down.
8. **Judge the whole cut, then isolate the problem.** First watch each view once at 1×. If a hit feels slow, count the frames between contact and release. If scale looks wrong, examine the visible silhouette against the nearest readable windows and roofs. Measure what the viewer sees as well as world units. Check the replay and alternate outcome last.

## The edit, frame by frame

All frame links are decoded from the two approved MP4s. Frame numbers are zero-based at 60 fps. The times are edit cues in seconds. Use the nearest displayed frame when a cue falls between frames.

### Shared room

| Time | Shot and reference frames |
|---|---|
| 0.00–0.78 | [Overhead positions](frames/Avery-018.png). Show the floor before changing angles. |
| 0.78–3.22 | Side view, then a closer shot at 1.55. [Relic near the jaw](frames/Avery-118.png). It disappears into the mask around 2.22. |
| 3.22–4.50 | [Hold the transformed curse](frames/Avery-231.png). Keep its feet and horns in frame. |
| 4.50–5.15 | [Avery raises a hand](frames/Avery-293.png). The viewer gets one interrupted reaction. |
| 5.15–6.10 | [Lean](frames/Avery-359.png) around 5.78. Cover the gap in about three frames starting near 6.02. |
| 6.10–6.30 | [Light ink plate](frames/Avery-366.png) for two frames, [dark plate](frames/Avery-369.png) for three, then [compressed contact](frames/Avery-375.png) for seven. |
| 6.30–6.45 | Avery leaves over two frames. [Empty space, extended fist](frames/Avery-384.png). The first distinct frame is 387. |

### Avery

| Time | Shot and reference frames |
|---|---|
| 6.45–8.27 | [First gap](frames/Avery-391.png), [second crossing](frames/Avery-432.png) and [foreground obstruction](frames/Avery-461.png). Use windows and debris to follow the route. |
| 8.27–9.15 | [Street camera](frames/Avery-506.png). The crater starts at 8.55. Cut away as the dust fills the shot. |
| 9.15–10.85 | [Avery in the crater](frames/Avery-600.png). The cloud lifts and the sound falls away. |
| 10.85–12.65 | [All three breaches](frames/Avery-707.png) in a separate reverse wide, with persistent smoke and embers. |
| 12.65–16.00 | [Braced look back](frames/Avery-890.png). The head lifts, the camera tilts, the last shot holds and fades. |
| 16.00 onward | [Private DM hold](frames/Avery-971.png). Only an explicit unlock resumes the street mock-up. The movie includes half a second of this state. |

### Tower witnesses

| Time | Shot and reference frames |
|---|---|
| 6.45–9.36 | Stay inside. After a short beat, [walk toward the opening](frames/Tower-492.png) starting at 6.83. |
| 9.36–11.25 | [Hold the curse at the breach](frames/Tower-617.png). The broken rail, glass, skyline and eye catch the light. |
| 11.25–13.65 | [Lift and pull back](frames/Tower-742.png) without a cut. Leave enough headroom for the horns. |
| 13.65 onward | [Return to the overhead fight](frames/Tower-853.png). The curse stays at (7.02, 0), the healer stays at (−0.86, 2), and Avery is absent. No wait screen. |

## What the earlier attempts taught us

| Attempt | Observation and decision |
|---|---|
| 1–2 | Inconsistent feet, eyes, body proportions and a run-up undermined the hit. A taller custom student rig made the style drift. Reuse the actual compact game cast. |
| 3 | Stride, ink contact and the solid city worked. The window cut abruptly shrank Avery and centering him through the trajectory made him seem to hang. |
| 4 | Comparing a 2.00-second chase with a 0.90-second blitz exposed how tying camera speed to movement makes every turn and tilt frantic. |
| 5 | Geometry checks passed, but a 60-pixel body above a roof with 32-pixel floors looked enormous. Correct projection alone could not fix the composition. |
| 6 | The wider city shot, purpose-built poses, reaction, street insert and quiet overhead landing worked. The aftermath ended too early. |
| 7 | Keep the impact quick. Give the reveal, the 2.10-second flight and the two different endings space. Mallow approved both cuts. |

The approach is reusable. A quieter scene might need only an establishing view, one reaction and a return to the board. Reserve the orbit, ink plates and destruction for scenes that warrant them.
