# CNS Cinema · moves and shots

Open [CNS Cinema](../../CNS-Cinema.html) and choose Relay or Crossing. Both are local studies. Start a new beat script from [Relay](scores/relay.json) or [Crossing](scores/crossing.json). Edit the short source to retime it. The editor shows and exports the expanded JSON.

## Direct an action

```json
{
  "title":"Interception",
  "cast":{"lead":["watcher",38,1],"scout":["avery",278,1,"guard"]},
  "beats":[
    {"frames":30,"move":["rush","lead","scout"],"shot":["follow","lead"],"say":"MOVE!"},
    {"frames":10,"move":["grab","lead","scout"],"shot":["pair","lead","scout"]},
    {"frames":18,"move":["shove","lead","scout",85],"shot":["pullback","lead","scout"]},
    {"frames":16,"shot":["push","scout"]}
  ]
}
```

Use one move per beat. Use act for other roles. Durations are frames at 24 fps. A move produces ordinary sprite, position and sound cues. It never changes HP, inventory or live positions.

| Move | Minimum frames | What to check |
|---|---:|---|
| rush, role, partner | 12 | One actor closes the gap and stops in reach. Keep both on the same floor. |
| grab, role, partner | 6 | Human Stride hands only. Begins within arm's reach. Check hair overlap and visible hand contact. |
| shove, role, partner, distance | 12 | Human pair. Pushes away by 24–160 pixels, default 64. Receiver skids to one knee. |
| evade, role, signed distance | 12 | Short hop with current facing. Default 88 pixels back. |
| vault, role, signed distance | 12 | Turns toward travel. Default 88 forward. Height follows distance. Check obstacle clearance manually. |
| recover, role | 19 | Ground to guard. Selects human or creature poses. |
| struggle, role | 42 | First push fails, dust settles, second succeeds. Use only when that outcome has been chosen. |

## Direct the camera

Shots transition from the previous lens toward the named subjects at the end of the beat. There is no cut when a caption appears. Use a separate beat for a deliberate extreme eye insert.

- `["follow","lead"]` leads a moving actor in the facing direction. It interpolates to the destination. Check the middle of a fast change of direction.
- `["pair","lead","scout"]` fits both silhouettes. `["pullback","lead","scout"]` eases out to a wider two-shot.
- `["push","scout"]` moves closer. `["reveal","scout"]` pans to a wider view. Use explicit camera coordinates for unusual blocking.
- `["orbit",-24,-164]` starts at −24° and sweeps −164°. Give it at least 24 frames. Beam 04 used 104. Use street, one orbit per take and no side camera moves. The whole take uses the district, holding the starting and ending angles outside the orbit. The intact city and parked cars share the perspective lens. Actor x and foot set world position and depth around (200,186). Check near crossings, direction, scale and visibility from both sides.

The district uses sprite actors drawn over a city plate. Actors sort against one another by depth. Cars and buildings do not automatically hide actors or prevent movement. Keep the action in open street space. The studio may skip frames during a complex orbit. Review a rendered MP4 at speed.

Use the [quick review commands](FAST-START.md) and inspect the actual handoff between moves. [Blocking](blocking.mjs), [shots](shots.mjs) and [projection](district.mjs) are the extension points. After edits run `node --test`, `node arena/cinema/check.mjs` and `node arena/cinema/package-studio.mjs`.
