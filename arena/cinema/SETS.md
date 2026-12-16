# Sets and props for builders

Mallow gives the prompt. The agent should build, place and check the assets and revise them from feedback. The controls below are optional. A new asset or room does not by itself call for a cinematic. See [the prompt and agency guidance](../../CNS-HANDOFF/FULL-SYSTEM.md#prompt-driven-visuals-and-player-agency).

Open [Sets & props](../../CNS-Cinema.html#workshop) to try the archive. In [CNS Cinema](../../CNS-Cinema.html), choose a side-view scene and click **Sets & props** to work with that scene instead. Pause at the frame you want to stage.

1. **Start with a place.** Use the current backdrop, choose Blank room or load West archive, East corridor or Night office. Pick an interior palette. Turn Cast on for a scale check. Home returns the editing view to world x 0–400. Pan changes the editing view only.
2. **Place an object.** Click a prop and drag it by its image. Grid snaps to 10 pixels. Arrow keys nudge, Shift moves 10 pixels. Use the list to reach a covered prop. Change size, color, mirroring and foreground as needed. A door has an open switch. A bookcase holds 0–12 books.
3. **Improvise.** Choose an editable object, or Draw prop for a blank 16 × 16 grid. Paint by dragging. Changing a swatch recolors every pixel using it. Erase makes transparent pixels. Place drawing adds the result to the set. Save prop keeps a reusable copy under My props. Duplicate and edit it without affecting the first copy.
4. **Keep a copy.** Save set and Save prop add snapshots to this browser's local storage. Export JSON and Export prop produce portable files. Use Import inside the workshop to open these. Browser storage can be lost or unavailable on local file pages.
5. **Use in scene** updates the active scene. Cancel discards uncommitted layout edits. Save scene writes the complete scene including its props. Use Open JSON in the main editor for a complete scene. The workshop's set file contains no cast or camera.

## For a fresh builder

Run from CNS STUFF. The extra set argument works with short beat scripts and expanded scenes. Reuse the same command with --check, then --board. Inspect framing before using --draft or exporting a movie.

```powershell
node arena/cinema/direct.mjs arena/cinema/scores/turn.json --set local/cinema/sets/east-corridor.set.json --board
```

Or add the following two fields to a scene or short script. Identifiers must be unique inside the set. A default shelf holds three books. The example shows two remaining.

```json
{
  "set": "interior",
  "environment": {
    "name": "Records room",
    "theme": "tide",
    "props": [
      {"id":"exit","kind":"door","x":55,"y":151,"open":true},
      {"id":"records","kind":"shelf","x":280,"y":152,"count":2}
    ]
  }
}
```

[Scenery records](../scenery.mjs) define the prop types, dimensions, palette, presets and validation. [Side rendering](scenery.mjs) draws them. [Stencils](stamps.mjs) are editable palette-indexed rows. Hexadecimal digits 0–f reference 16 swatches and dots are transparent. See [an editable scene](scores/archive.json). Run `node arena/cinema/package-studio.mjs` after source changes.

## Scope

These sets use side-view world pixels. Position is the bottom center of a prop. A set is a snapshot for the shot. It has no collision, automatic changes over time or sync to a session. The district orbit still uses its original 3D city. For later tabletop integration, keep object IDs, individual state and appearance together. Add board positions, visibility checks and interaction rules separately. Keep unrevealed room contents and private files off player surfaces.
