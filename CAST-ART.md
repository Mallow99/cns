# Platform 04 pixel guide

Private CNS visual study · 11 December 2026

Mallow wants crisp pixel edges, an upright stance, and designs that a fresh chat can reproduce. He liked the curses. Keep their different body plans. Full color is the working direction. Seals are out. Ink and paper remains an optional comparison. None of these trial looks have been selected for the live game.

## Start from the code

Use Node 24+ and `node serve.mjs`. Open [Platform 04](http://127.0.0.1:4187/#casting). In [arena/actors.mjs](arena/actors.mjs) find `platformArt()`. Its cast data, palette, primitives, motion and effects generate the art. The older experiments in the same file use different proportions. [arena/app.mjs](arena/app.mjs) contains `castingStudy()` for the viewer. The DM session and player mirror are separate.

### Exact full-color reference

![Native resolution standing poses](qa/fixtures/platform-idle.png)

From left to right, the first row is Aki, Avery, Violet, Kido and Fumi. The second is Jun, Kaya, Iori, Reed and Bell. The last is Fare Eater, Blue Hour, Lost Property, The Underpass and Fold.

The sheets are tests. Draw the art procedurally. To reproduce a single frame in a canvas with a 96 × 80 backing store, use this in a local module.

```js
import { platformArt } from './arena/actors.mjs'
const { cast, figure } = platformArt()
const ctx = canvas.getContext('2d')
ctx.fillStyle = '#47475d'
ctx.fillRect(0, 0, 96, 80)
ctx.save()
ctx.translate(48, 40)
figure(ctx, cast.findIndex(p => p.name === 'Avery'), 0, 0, 'Idle')
ctx.restore()
```

Use a stable motionSeed in each record. It sets the idle phase and facing independent of lineup position. Use shared cut, jacket, accessories and effect fields instead of branching on student names. Keep the 15 example records and seeds together with this guide in future handoffs.

## Human pixel landmarks

Measure in native pixels relative to the figure origin, positive y down. In a neutral pose, the head is centered at (0, −7). Its main outline spans 15 pixels. Leave the chin above the visible collar stripe at y = 1. Keep the shoulder line level with sleeve starts at (±5, 1). Hands rest by the coat at (±7, 7). The short coat covers y = 0 through 9 and the long one through 12. Join the boots to the legs, with centers at (±3, 12) and soles at y = 14. Idle blinking leaves these anchors fixed. A step lifts the jacket and head by at most one pixel. Keep the head centered while idle. Avoid a permanent forward lean.

| Part | Colors |
| --- | --- |
| Outline, uniform, shade, collar highlight | #121123, #343952, #17182d, #858ca9 |
| Buttons, pale trim, default skin | #ffc15a, #ffefcc, #f6bd8e |
| Aki, knot and cuff | #f16a32, #943025, accent #ff8644 |
| Avery, crop and wraps | #fff6e4, #b2aabd, accent #63e9df |
| Violet, tails and long coat | #553a6c, #2c2147, accent #ee83bd, skin #b87454 |

Use integer pixel runs, filled rectangles and stepped outlines. Keep soft lighting separate from hard sprite edges. The platform is 440 × 282. The inspection canvas is 96 × 72. Each uses the largest fitting whole physical pixel multiple, with a minimum of 1. CSS width equals native width times that multiple divided by devicePixelRatio. A narrow platform can scroll. Names sit on their own overlay. Avoid stretching either art canvas to fill a fractional remainder.

## Evidence and invention

The three technique previews follow [Aki's Phlogiston](https://app.notion.com/p/428e7829261d816abd9ac2be8d1fdd35), [Avery's Black Pitch](https://app.notion.com/p/428e7829261d81d4b570d461e1188c60) and [Violet's Bloodhound](https://app.notion.com/p/428e7829261d818b8a01f2ff66769af0). Flame Shot travels as a compact flame. Pour leaves a black pool. Trail traces a path. These are animation samples with no rule effects. The student labels come from Notion. The three appearances, shared uniform, effect colors and all other performers are illustrative. Keep private roster details out of served files. Recheck Notion read-only before treating a design as established.

## Reproduction check

Run `node qa/browser.mjs casting` with Chrome and Playwright. This compares decoded pixels for [Idle at 0 ms](qa/fixtures/platform-idle.png), [Move at 420 ms](qa/fixtures/platform-move.png) and [Signature at 1250 ms](qa/fixtures/platform-signature.png). Each sheet has five columns and three rows of 96 × 80 cells. The check also compares the rendered screen crop to the source pixels in both views at display scales 1, 1.25, 1.5 and 2.

If a check fails, compare the corresponding `local/check-platform-*.png` to the fixture and inspect the reported positions. Keep the reference files intact when investigating drift. After an intentional redesign, `node qa/browser.mjs casting --record-art` replaces all three baselines. Inspect them and rerun without the flag. Run `node --test` and `node qa/browser.mjs pixels` for existing mechanics and stage privacy.

## Annex field test · 12 December 2026

The [field test](http://127.0.0.1:4187/#field) uses the Annex layout and the 22-pixel court grid. It is a visual comparison with free movement, open doors, a sample shelf in Records and every room visible. The live game, turn costs and saves are separate. Talk cues facing and a bubble for Discord. The strike and throw are rehearsals.

The smaller board figures use `fieldCast` and `fieldAvatar` in [arena/actors.mjs](arena/actors.mjs). Keep recognizable colors and cuts across the eight treatments. The same angle drives hands, eyes or rim marks. A gold diamond shows where the selected figure faces. Combat can preserve the current appearance, change stance or switch styles. Selection and position stay fixed. Count badges indicate shared squares. Original curse anatomy comes from Platform 04. The large luggage curse extends beyond a single square visually.

Pocket and Stride are experimental elevated views on the same flat grid. Pocket has the shorter proportions. Stride has a swept fringe, longer steps and a scarf that moves independently of the feet. Compass looks directly down and samples the hair and uniform in eight directions. All three use `fieldSprite`. Build each pose from the roster traits in `fieldPalette`, stamp into the 32-pixel work area, then outline the assembled pixels once. The 22-pixel square stays fixed. Avoid canvas rotations and fractional scaling. Keep the experimental cameras inside the study.

**Pocket is the live figure style (Mallow, 13 December 2026).** The DM board, the Discord stage and every player seat draw people with `fieldAvatar(…, 'Pocket', …)` through `arena/render.mjs`. Roster names such as Aki and Avery keep their study look. Other figures get a Pocket look from their appearance seed. Curses use the study creatures. Walking uses the Pocket step, strikes and throws use the extended pose, and combat uses the ready stance. A downed figure turns a quarter, which keeps the pixels square. The older `drawChar` figures remain in `actors.mjs` but are no longer drawn on the table.

The controller is `fieldStudy` in [arena/app.mjs](arena/app.mjs). Keep the private name mapping in [host/field.mjs](host/field.mjs), outside served code. The ten entries follow the [private roster](https://app.notion.com/p/428e7829261d8179a27ef2f6ce4d9bdb). The three staff roles come from the [Kobe school draft](https://app.notion.com/p/428e7829261d81118391dd0912a5bde5). All looks and positions are trial designs. The browser uses neutral labels for the added students and staff. Regenerate the standalone local file after code changes with `node host/field.mjs`.

Run `node qa/browser.mjs field`. Compare [the original sheet](qa/fixtures/field-poses.png) with `local/check-field.png`, and [the new sheet](qa/fixtures/field-rpg-poses.png) with `local/check-field-rpg.png`. Columns follow the ten student slots and three staff slots. The first sheet groups Overhead, Miniature, Silhouette, Spirit and Chess. The second groups Pocket, Stride and Compass. Each group shows idle, facing right and reaching diagonally on 26-pixel reference cells. Students take a ready stance in the last two frames. A two-pixel margin around the normal 22-pixel footprint catches extended poses. Only use `--record-field-rpg` for deliberate updates of the new sheet, or `--record-art` for both. The test also generates `local/field-rpg-lineup.png` from the paused crowd scene.
