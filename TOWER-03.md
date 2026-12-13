# The breach · Third rehearsal

This is the current direction for the standalone visual study. The second rehearsal's custom tall student rig and running cycle are retired. Keep the DM table, Notion, live AI and linked encounters out of this test.

## What Mallow decided

- “We can just use teh side pov of the sprites” — use the compact Stride students from the field study. Keep Avery's ivory crop, wrapped hands and turquoise trim. Characters keep their scale and foot contact when the view changes.
- Injured curse, swallowed relic, about a second of transformation. Sleek humanoid, “taller then the sorcerers atleast.” Show a lean, then “shoots forward in a snap motion.” The impact needs its own anime drawing.
- Use a continuous orbital camera in a 2.5D city. The [motion reference](https://tenor.com/view/99mob-psycho-gif-17969812) at 10.6–12.6 seconds shows a change of façade, an expanding blast and a different building filling the frame briefly. Apply the motion to an original scene.
- Buildings hide the person. Show the impact on each side, then the crater. The tower witnesses stay behind. Avery sees his landing before the black hold. A timely shield intervention cancels the launch.

## Test choices

Keep this a short, replayable shot. The room, orbit, shield and camera timings are rehearsal choices. Test a near-instant dash, graphic contact, a real foreground obstruction and independent exit bursts at normal speed. Step through contact and confirm the target's view diverges only at the breach. Do not treat these choices as settled combat rules.

## Review attempt 3

Open [the offline rehearsal](CNS-Breach-03.html). Sound is optional here and included in both videos. The strike has a brief high-contrast flash.

- Select **Before impact** and step with the arrow keys. The curse covers the gap in three frames at 60 fps. **Contact** jumps to 4.4 seconds.
- Watch **Orbit** at normal speed. A separate tower fills the shot around 6 seconds. Avery lands around 7.5 seconds and reaches the black hold at 9.5 seconds. **Unlock Avery** ends the hold.
- Switch to **Tower** and replay. The witnesses stay in the room. Turn the shield on and replay to check the alternate outcome.

The characters are sprites. The city camera moves through 3D geometry. Building damage, flight and the crater are scripted for this shot. The view selector simulates two perspectives on one computer.

## Rebuild

Edit `arena/breach/` and run `node host/breach.mjs` to rebuild the standalone HTML. Run `node qa/breach.mjs` for the browser checks. Export [the launch](CNS-Breach-03.mp4) with `node qa/breach-export.mjs` and [the shield cut](CNS-Breach-03-Shield.mp4) with `node qa/breach-export.mjs --shield`.

