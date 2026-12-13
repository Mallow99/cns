# The breach · Two perspectives

**Approved final cut.** Use the [Breach 07 handoff](HANDOFF-BREACH-07.md) for source, process notes and a rebuild that preserves the original files.

[Avery](CNS-Breach-07-Avery.mp4) · [Tower witnesses](CNS-Breach-07-Tower.mp4) · [Offline rehearsal](CNS-Breach-07.html)

Mallow wanted the sequence to breathe and asked to see the buildings from Avery's landing site, then the curse at the broken edge for everyone still in the room. The storyboard's final two panels guide these separate endings. The camera never shows Avery's landing to the tower witnesses.

## Review

Select a view and use **Aftermath** to skip directly to that ending. **Before impact** lets you change the shield outcome. Use the arrow keys to step through the movement. The offline file is a DM rehearsal with both perspectives accessible. The videos are separate.

| Time | Avery | Tower witnesses |
|---|---|---|
| 0–6.45 s | Shared transformation, reaction and impact | Same scene |
| 6.45–8.55 s | Flight across the city and street impact | The curse crosses the room toward the shattered window |
| 8.55–10.85 s | Dust clears over the crater | The curse stops at the breach, with glass and wind in the room |
| 10.85–12.65 s | Wide reverse angle on the three smoking buildings | Camera starts rising back to overhead at 11.25 s |
| 12.65–16 s | Avery braces on one arm and looks up before the DM hold | Camera reaches the board at 13.65 s with the curse at the edge and the healer still in place |

The arm brace is a staging choice and leaves standing and further movement to the DM. In this rehearsal the curse's walk ends at the window and that position carries into the overhead view. No campaign state is changed. The shield still prevents the launch.

## Rebuild in a working copy

The ending cameras and poses are in `arena/breach/perspectives.js`. The [sixth rehearsal](TOWER-06.md) is preserved.

```powershell
node host/breach.mjs --perspectives
node qa/breach.mjs --perspectives
node qa/breach-export.mjs --perspectives
node qa/breach-export.mjs --perspectives --tower
```
