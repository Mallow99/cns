# The breach · Launch comparison

Mallow asked to “Test 1 and 2, i want to see both.” Both are experiments. Neither sets a combat rule or changes when a player can call pause. [Attempt 3](TOWER-03.md) remains the visual baseline.

[Watch the nine-second comparison](CNS-Breach-04-Compare.mp4) or [open the offline player](CNS-Breach-04.html). The clips have sound and brief high-contrast impacts. In the player, choose a cut and press **Replay from lean** for Avery's unshielded launch. **Restart** returns to the injury and relic. Use the arrow keys for single frames.

| At 60 fps | [1 · Chase](CNS-Breach-04-Chase.mp4) | [2 · Blitz](CNS-Breach-04-Blitz.mp4) |
|---|---:|---:|
| Punch | 4.40 s | 4.40 s |
| Window | 4.65 s | 4.65 s |
| First wall in → out | 4.97 → 5.15 s | 4.80 → 4.88 s |
| Foreground tower fills frame | 5.42 s | 5.02 s |
| Second wall in → out | 5.70 → 5.92 s | 5.15 → 5.25 s |
| Street impact | 6.65 s | 5.55 s |
| Black hold | 8.55 s | 7.45 s |

## What to look for

The last indoor frame and first exterior frame previously projected Avery at 135 and 54 pixels on the 640 × 360 canvas. Both takes now project him at 118 and 112. These numbers measure the scale of his body before rotation. His white hair should stay easy to locate as the camera crosses the window. The original orbit pinned him near dead center for much of the flight. He now moves across the frame as the camera catches up, swings past the foreground tower, then settles on the crater.

**Chase** gives the eye time to find Avery after the tower. **Blitz** compresses both collisions into one quick chain. Watch once at normal speed and see whether the second wall reads before the landing. Both versions keep the camera moving through the flight. The pauses belong to the curse's lean, the five-frame impact drawing and the aftermath.

## RPG references

- [Octopath Traveler II's developers on 2.5D camerawork](https://www.unrealengine.com/developer-interviews/octopath-traveler-ii-builds-a-bigger-bolder-world-in-its-stunning-hd-2d-style) discuss how far the camera can rotate around pixel characters. The test here keeps the character sprites intact and changes the camera distance and framing.
- [Sea of Stars on timed hits](https://blog.playstation.com/?p=366730) ties actions to animation cues. Here the lean is the cue and the contact drawing is the pause. The nine extra frames before release are gone. No timed button input was added.

## Rebuild from the repository root

Run these in order with Chrome, Playwright, Node and FFmpeg installed. The first command builds the offline player. The last combines the two movies.

```powershell
node host/breach.mjs --compare
node qa/breach.mjs --compare
node qa/breach-export.mjs --compare
node qa/breach-export.mjs --compare --blitz
node qa/breach-compare.mjs
```

The camera, traversal and damage are scripted. **Tower** stays with the witnesses. **Shield on** cancels the launch. The player simulates the two views locally.
