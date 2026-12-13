# The breach · Sixth rehearsal

[Launch](CNS-Breach-06.mp4) · [Shield](CNS-Breach-06-Shield.mp4) · [Offline player](CNS-Breach-06.html)

Mallow asked for a launch that “really looks like a gun shot” and questioned the character scale and cutscene feel of [Attempt 5](TOWER-05.md). The previous scale check ignored the visual comparison between a foreground sprite and distant windows. In frame 281, Avery spanned 60 native pixels above a rooftop with 32-pixel floors.

## Choices to review

Watch at normal speed with sound first. Contact includes a brief high-contrast flash. The timings and cut points are experiments.

| Time | Shot |
|---|---|
| 0.00–3.22 s | Overhead board, side view, then the injured curse swallowing the relic |
| 3.22–4.15 s | Hold the new silhouette against the windows |
| 4.15–4.65 s | Avery blinks and starts to raise his guard |
| 4.65–5.50 s | Return to the full gap for the lean and snap forward |
| 5.50–5.85 s | Ink impact, folded pose, then the extended fist in empty space |
| 5.85–7.15 s | Wide skyline and orbit. Follow the flashes of breaking windows, the gap behind the nearer tower and the exit through the second wall |
| 7.15–7.87 s | Fixed street camera. Avery enters from above, striking at 7.35 s |
| 7.87–10.20 s | Cut through dust to overhead silence. Look for the white hair before the hold |

The airborne sprite spans 11–14 pixels along its longer screen dimension in the wide city shot at 640 × 360. The tradeoff is that viewers follow the trail and glass during the crossing. Cars, lamps and the road establish the closer scale on landing. The player can step through with the arrow keys. **Tower** stays behind. **Before impact** lets you test the shield.

## Rebuild

The shot list and character poses live in `arena/breach/film.js`. Destruction and timing are scripted. The standalone files simulate the perspectives locally.

```powershell
node host/breach.mjs --cinematic
node qa/breach.mjs --cinematic
node qa/breach-export.mjs --cinematic
node qa/breach-export.mjs --cinematic --shield
```
