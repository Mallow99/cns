# Directing an original CNS scene

Start with [short beat scripts](FAST-START.md) for movement, contact, dialogue and landing tests. The same commands accept these scripts and the full scene format described here.

See [Moves and shots](MOVES.md) for the role-based choreography, camera presets and street orbit. The expanded human poses include grip, caught, brace and fallen.

Open [CNS Cinema](../../CNS-Cinema.html) offline. Choose an example or open your own JSON, pause on a key frame, swap the cast, and click Edit JSON to change the script. Apply the scene before saving. Save scene exports the active JSON. Save board produces a PNG. Use the command line for MP4. Changing away from the platform removes the train effect from the edited copy. Reload the preset to recover it.

Run `node arena/cinema/package-studio.mjs` after renderer or example changes. Presets are bundled locally. To repeat the creature comparison, run `node arena/cinema/compare.mjs`. The outputs are local/cinema/creatures/lineup.png and movement.mp4.

## Impact studies

Open the [synchronized review player](../../CNS-Black-Flash.html) and use Loop hit. A, B and O select the two experiments and the earlier Mire export. All cuts contain brief high-contrast frames. Contact is frame 112. The original takes 13 frames to slide away. [A](scenes/flash-a.json) compresses for ten frames and crosses the platform in five. [B](scenes/flash-b.json) holds for six with a close insert and crosses in four. Mallow prefers B's stylized timing.

[Compare B and C](../../CNS-Aftershock.html) on the same frame. [C](scenes/flash-c.json) is an experiment in showing what the hit does to Mire. It keeps B's first 112 frames and 252-frame runtime. Render flash-b.json and flash-c.json with direct.mjs, then run `node arena/cinema/package-flash.mjs --aftershock`. The original A/B/O page stays intact.

- For Mire, start `{"kind":"aftershock","target":"curse","at":112,"duration":140}` at contact. It advances through hitstop. Keep it active through the last injured pose. Key buckle, tumble, down, kneel, down, rise and guard to show a failed first attempt. Consecutive tumble keys share one full turn. The two flight arcs set the heights and landing times.
- Use `{"kind":"grimace","target":"curse","at":140,"duration":19}` for the three-eye insert. The injured anatomy and portrait are specific to Mire. Recasting another creature skips the portrait and uses its own poses. Review the gap and draw a matching reaction before presenting a recast.

- Actor `cadence` is a list of [firstFrame, exposureLength] pairs. For example `[[0,3],[108,1],[135,2]]` steps on threes, runs full-rate through contact and then steps on twos. Each new pose starts immediately. Camera and audio keep their own clocks. Use stop to lock camera and poses together. Effects and sound keep advancing during stop.
- Human poses coil, drive and plant use a planted stance and the native sprite upper body. Use buckle and tumble for the creature. The actor's optional `flight` list contains [start, landing, peakHeightInPixels, peakRotationInRadians]. Set x keys for horizontal motion. The arc supplies lift and roll. End the arc before starting the next one.
- Add pinch for the initial contact mark, streak behind a fast actor, impact with optional style crush or ink for a short value reversal, surge for the expanding discharge, then fracture to leave a trail of broken tiles. Knuckle is a human-only extreme insert. Tilt banks the lens briefly. Keep both effects short and review the landing against the original floor line.
- Sound cues include load, snap, thump, rupture, rumble and chip. Styled impacts cut the score around the hit. Layer sound effects explicitly. Recheck sync if retiming.

To rebuild, run `node arena/cinema/direct.mjs arena/cinema/scenes/flash-a.json` and the same command for flash-b.json. Then run `node arena/cinema/package-flash.mjs`. The player embeds both movies and the preserved local/cinema/scenes/last-train-curse-mire/preview.mp4. Rebuilding the studio alone does not update the movies.

Use the CNS STUFF root with Node 24, @napi-rs/canvas, FFmpeg and FFprobe. No web server, API key, network or campaign data is needed. Keep new scene names lowercase with hyphens. All drawings and sounds are sampled from a 24 fps frame clock.

## Shortest working example

Save a new JSON file, for example `arena/cinema/scenes/arrival.json`. Change the action, locations and timing to tell your own story. The only required fields are title, frames, set, actors and camera.

```json
{
  "title":"Arrival","frames":96,"set":"roof",
  "actors":{
    "visitor":{"look":"aki","foot":186,"scale":3.8,
      "keys":[[0,-35,"run",1,"linear"],[36,155,"skid",1,"out"],[48,183,"guard",1]]}
  },
  "camera":[[0,200,112.5,1],[95,170,121,1.12]],
  "fx":[{"at":36,"kind":"dust","duration":26,"point":[158,185]}],
  "sound":[[14,"step"],[25,"step"],[36,"hiss"]],
  "marks":[[22,"Approach"],[40,"Skid"],[81,"Listen"]]
}
```

```powershell
node arena/cinema/direct.mjs arena/cinema/scenes/arrival.json --check
node arena/cinema/direct.mjs arena/cinema/scenes/arrival.json --board
node arena/cinema/direct.mjs arena/cinema/scenes/arrival.json
node arena/cinema/direct.mjs arena/cinema/scenes/arrival.json --cast visitor=watcher --board
```

Output lives in `local/cinema/scenes/arrival/`. Add `--name arrival-v2` to preserve earlier takes. Cast overrides append a suffix automatically. Each full render produces board.png, preview.mp4, scene.json, review.json and mixed.pcm. Check mode just validates. Board mode renders selected frames. Render again after edits before relying on a movie. A complete demonstration lives in [last-train.json](scenes/last-train.json).

## Shot language

- Use 2–2880 frames. Frames start at zero. Set may be `street` (Beam shops), `platform` (rail station), `roof` (open skyline) or `interior` (custom room). See [Sets & props](SETS.md) for optional environment data. The native screen is 400 × 225. Start with center [200,112.5] and zoom 1. Keep the horizon in frame. All positions are in world pixels. Positive x goes right and y goes down. Positions may extend beyond the native frame.
- Camera keys are [frame, centerX, centerY, zoom, optionalCurve]. Use zoom 1 to 3.5. Keep centerY around 112.5–130 for a normal wide. Actor keys are [frame, footX, pose, facing, optionalCurve]. Facing is 1 for right, -1 for left. Camera and every actor start at frame 0 and keys strictly increase. The curve belongs to the **outgoing** interval. Use smooth by default, linear for steady movement, in for acceleration, out for braking, hold to cut at the next key. The last key holds. Poses change on their key.
- Roles are named independently of the character. Each has a look, foot (baseline y), scale (native pixels per sprite pixel), keys and optionally visible [first,last] inclusive. Use avery, watcher, aki, medic or hollow. Human height is about 20 × scale. Hollow is a taller masked curse, about 38 × scale. A good starting foot is 185 and scale 3.5. Lower the scale for distant actors. Higher foot values draw last. Use visible for entrances or reveals in an offline movie. A scene file is private and contains the entire cast.
- The four curse looks are hollow (original angular), mire (hunched), lilt (humanoid) and wake (draped). Use `--cast curse=mire` with last-train.json. Poses are idle, guard, walk, run, lean, dash, strike, recoil, skid, kneel, down and rise. The three new creatures also have a 14-frame turn for the head or shoulders. Change the direction key for a full facing reversal. Movement follows x keys. Each body has different pose detail. Keep the short action poses brief. Use `contacts` like [[48,"lead","foe"]] to check expected framing, facing and distance.
- Add optional `marks` as [frame, label] pairs for up to 24 storyboard images. Put marks on both sides of the hardest transition. Default boards sample six frames.
- FX use {at,kind,duration} in frames. A position defaults to camera center. Use point [worldX,worldY] or target "role" (torso) with optional offset [dx,dy]. For a landing, anchor dust and scar at the feet with a fixed point. Use color "#rrggbb" and direction 1 or -1 where applicable. Effects end before at+duration. All must fit within the movie.
- For a target, optional `"anchor":"face"` follows the drawn creature's face or estimates a human head. Use `"anchor":"feet"` for footfalls. Torso is the default. Local FX include charge, spark, ring, debris, dust, scar and impact. Use impact for one or two high-contrast frames and warn viewers. Extend scar through the final frame to keep the damage. Echo samples a moving human's earlier poses. Stop holds the performers and camera while FX and sound advance. Hold the matching positions through release or the motion will jump ahead.
- Screen effects include rain, rush, fade (direction -1 fades in), eye (extreme human insert, requires target), caption (text in A–Z, digits, spaces or !?.- up to 24 characters). Train traverses the platform behind the actors. For a street shot keep x in the first few blocks. Choose the interval of each effect explicitly. Multiple cues can happen at once. Overlays paint in array order.
- Music accepts drive, suspense or off. Optional sound pairs [frame, cue] use bell, step, wind, rise, hit, crash, pulse, chime or hiss. Drive leaves a gap around the first impact. A full render includes audio even for a silent movie.

## Extending the kit

This language covers side-on shots with layered depth. For continuous spatial orbits use the [existing perspective lens and city example](README.md) with a JS recipe. Add new reusable renderers in sets.mjs, perform.mjs, paint.mjs or sound.mjs and update timeline.mjs, the guide and tests together. Keep scene names and story decisions out of drawing code. A JSON file cannot run scripts or call the live table. Validate and inspect the actual board before presenting any shot.

Run `node --test` and `node arena/cinema/check.mjs` after engine changes. Follow [the visual guide](DIRECTION.md) for continuity and review.
