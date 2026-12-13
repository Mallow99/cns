# The breach · Steady orbit

[Watch the cut](CNS-Breach-05.mp4) or [step through the rehearsal](CNS-Breach-05.html). Sound is optional in the player. Contact includes a brief high-contrast flash.

Mallow asked to “just speed up his velocity” and keep Avery in scale with the buildings. I chose to let him briefly outrun the frame. The city camera follows a timed path of its own. Changing Avery's speed no longer speeds up the orbit.

| Time | What to check at normal speed |
|---|---|
| 4.40 s | Five frames of impact art give way to four frames on the punch. The camera stays still. |
| 4.55 s | Avery crosses the room in three frames. |
| 4.60 s | The exterior opens wide. Avery leaves the right edge just before the first wall. The trail fades outside it. |
| 5.07 s | Avery clears the first building. The second wall catches him twelve frames later. |
| 5.45 s | A separate tower fills the frame as the camera sweeps past. |
| 5.70 s | He bursts through the second building and drops toward the street. |
| 6.05 s | The camera continues over the crater, then settles before the fade. |
| 8.60 s | Only Avery gets the black hold. The tower witnesses stay behind. |

The renderer uses a 1.76 m figure and 3.6 m floors. Window bays are approximately 1.8 m wide. Narrow walls get fewer windows. The shot has no camera shake or banking. Wall traversal and damage are scripted, with extra time inside each building for the debris and camera movement.

## Rebuild

```powershell
node host/breach.mjs --steady
node qa/breach.mjs --steady
node qa/breach-export.mjs --steady
```

The [two earlier cuts](TOWER-04.md) remain available separately.
