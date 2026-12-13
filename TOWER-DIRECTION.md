# CNS · Tower visual standard

Mallow's direction, from the earlier planning chat and the first motion review

- “You can still tell different students.” Stride is the starting reference. Use the [cast guide](CAST-ART.md) and [actual poses](qa/fixtures/field-rpg-poses.png) before drawing. The sample cast is illustrative.
- “The art style needs to fit the scene.” Show positions in overhead combat, acting in the side view and scale in the city. Let the audience recognize the same person and room throughout.
- “Why is the healer off the ground?” Her boots, shadow and floor must agree, even as the camera changes. A closer character at equal height should read larger.
- “Should it not be an anime style impact frame” means the strike needs a designed contact pose and a beat of its own.
- “It’s just this sprite plastered over.” Test the launch in motion. A person should be roughly half a floor tall. A trail can help the viewer follow a tiny figure.

## Working choices for the second rehearsal

These are test settings. Keep or revise them after viewing the motion.

1. Use one procedural sprite rig per body type. Carry the same head, eye marks, haircut, uniform, wraps and accessories from the board through close shots and flight. Use Avery’s ivory crop and turquoise trim, the medic’s dark hair and pale coat, and a single horned mask motif through the curse's transformation.
2. Place every actor and prop on one floor in metres. Project their feet, shadows and heights through one camera. Use an upright sprite convention like Stride on the overhead board. Camera pitch controls the floor projection. Avoid shrinking actors by role.
3. Show the relic enter the mask. Unfold the same creature, pick a target, coil, push off, plant and strike. Stage the healer outside the line of travel. Separate the cue from contact so a live player has time to call pause.
4. Check the fist against the target at contact. Hold the compressed pose, use a graphic silhouette and directional strokes, then release into debris and a moving camera. Protect the shield branch from broken glass and launch effects.
5. Review full speed and single frames at the same times on both branches. Check the start, camera descent, transformation, charge, contact, pullback, landing, hold and return. Check the tower witness separately. Automated tests cover geometry, state and controls. The visual judgement still belongs to the viewer.


## Reproduce and review

Open [The breach](CNS-Tower.html) locally in a browser. The file contains the cast data and the scene. It makes no network requests. This is a solo rehearsal. The viewpoint selector, time slider, rewind and shield are test controls.

- Watch once at 1×. The camera drops into the room, the curse lifts the red object, unfolds and accelerates. The top floor and street use upright Stride-style sprites with one projected position for each actor.
- Choose **Contact** to stop at 10.50 seconds. Use the arrow keys to step by 1/60 second. Check the body silhouettes in both ink frames and the follow-through as the color returns. The sequence contains a brief high-contrast flash.
- Choose **Before impact**, enable **Shield**, then play. The window stays intact. Switch to **Tower** and replay with the shield off. The witness sees the breach and stays with the healer. In Avery’s view, click **Unlock Avery** after the hold and click the road to move.
- Review the [launch](CNS-Tower.mp4) and [shield](CNS-Tower-Shield.mp4) exports. Both videos are silent. The rehearsal controls and street interaction are only in the HTML.

From the project root, use Node 24+ to rebuild with `node host/tower.mjs`. Run `node qa/tower.mjs` with Playwright and Chrome. It checks the cast reference, projected height, visible soles, fixed support feet, strike placement, rewind, camera split and unlock. Use `node qa/tower-export.mjs` and `node qa/tower-export.mjs --shield` with FFmpeg to replace the two preview movies.

The source of the colors and accessories is `fieldCast()` in `arena/actors.mjs`. The rehearsal uses its own higher-resolution pose drawings in `arena/tower-cast.js`. The floor and camera are in `arena/tower-stage.js`. Playback and the flight are in `arena/tower.js`. The street, city damage and outcomes are scripted for this test. They do not write to a live session.
