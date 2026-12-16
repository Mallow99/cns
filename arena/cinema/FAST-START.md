# CNS Cinema · start here on Astra Medium

**Major events on the local table** — See [Event rehearsal](EVENTS.md). It connects private preparation to the local host, current witness sight, rendered clips and interruptible playback. The original offline path below remains separate. Keep small actions in play.

Read pages 2-3 of the [Medium handoff](../../CNS-HANDOFF/CNS-Medium.pdf) for the latest priorities. Pages 6-7 describe the private prep step. Run `node arena/cinema/prepare.mjs --list` for a compact inventory. The agent converts Mallow's request into a brief. Use `briefs/rehearsal.json` for a prepared cast swap and `briefs/surprise.json` for a missing-art check. There is no automatic prompt service or player delivery.

Mallow wants future chats to maintain cinematic quality with less work. Read [AGENTS.md](../../AGENTS.md) and Mallow's latest direction. Keep the approved movies intact. Work locally, with no seat data, live calls or gameplay changes.

**First decide if a cutscene belongs here.** Mallow wants the agent to turn his prompt into the finished visual and handle the edits. Routine actions and location changes stay in play. Reserve cinematics for significant moments where no player can act. Stop at the next decision. Treat the archive, corridor and prop samples as development fixtures. Never make Mallow assemble the result in the editor.

## Pick one starting point

- **New side view** — Copy [Turn](scores/turn.json) for staging, warning, reversal and an eye insert. Copy [Counter](scores/counter.json) for a right-to-left attack and a damaged landing. Change the action and staging to fit the request. Both are engineering examples awaiting art review.
- **Black Flash** — Mallow prefers B's stylized timing and wanted the curse to feel the blow. [Aftershock](scores/aftershock.json) calls C's existing tracks. Set `finale` to `stylized` for B. Changing only the cast is a replay. For a new lead-in, see below.
- **Paired movement** — Copy [Relay](scores/relay.json) for a continuous run-up, grab, shove, evade and vault. [Crossing](scores/crossing.json) combines a failed first recovery and a real street orbit. Both are studies in the editor. See [moves and shots](MOVES.md).
- **Destruction or split views** — Use the spatial JS path in [README](README.md). See [Beam 04](../../CNS-Beam-Animation-04.mp4) at frames 324–427 for the city orbit and [Breach 07](../../docs/breach-07/PROCESS.md) for separate witnesses. Keep the launched player's flight private.

**New environments and props** — Use [Sets & props](SETS.md) to create a room or reusable object, or pass a saved layout to the director with `--set path/to/place.set.json`. Mallow wants [future tabletop integration](../../CNS-HANDOFF/FULL-SYSTEM.md#environment-creation-is-a-priority). The current editor works offline with side-view scenes.

## Iterate on the hard part first

From CNS STUFF, copy your starter to a fresh lowercase name. Substitute that path below. The scripts need Node 24, @napi-rs/canvas, FFmpeg and FFprobe.

```powershell
$scene = 'arena/cinema/scores/counter.json'
node arena/cinema/direct.mjs $scene --check
node arena/cinema/direct.mjs $scene --board
node arena/cinema/direct.mjs $scene --draft hit
```

Inspect the board before motion. For any specific window use e.g. `--draft 24:64` inclusive. Drafts keep the original clock and audio, render at 800 × 450 and write to a separate subfolder. For a final export omit the flag. Add `--name take-two` to keep another take. Use `--cast scout=watcher` for a role test. The default output lives under `local/cinema/scenes/score-NAME/`. Open a short script directly in [CNS Cinema](../../CNS-Cinema.html). Edit JSON and Save scene use the expanded tracks. Keep your short script for revisions.

## Write only the changed beats

One second is 24 frames. `cast` maps roles to `[look,x,face,pose,foot,scale]`. Only look and x are required. Humans are avery, watcher, aki and medic. Creatures are mire, lilt, wake and hollow. Face right with 1, left with -1. Camera starts at [200,112.5,1] on a 400 × 225 canvas. Sets are roof, platform, street and interior. Music is off, suspense or drive.

- Give each beat `frames` and any combination below. Time offsets start at zero in every beat. Leave unchanged actors alone. Every actor is present from the start. Use full [scene JSON](AUTHORING.md) for visibility windows or custom paths.
- `"act":{"lead":["run",242,1],"other":"guard"}` moves lead to x 242. A pose by itself holds position. The optional fourth and fifth entries set easing and flight height. Follow flight with `"land":"lead"` and a down or skid pose. A landing leaves a mark. `"step":3` holds drawings on threes until changed. Return to 1 for a snap.
- `"camera":[220,130,1.3]` moves the camera to that center and zoom over the beat. `"eye":"lead"` uses the human's palette. `"say":"MOVE!"` shows up to 24 uppercase characters. Keep the camera continuous through a shout.
- `"hit":["lead","other","heavy"]` uses current spacing, facing and floor height. Stage the actors first. At default scale try a 60–70 pixel gap for a human versus a curse. Tap, heavy and ink hold 2, 4 and 6 frames. Give the beat at least two more frames, then author displacement separately. Ink adds a human fist insert. Inspect actual hand contact. The automatic check only estimates reach.
- `"sound":["wind",[5,"step"]]`, `"fx":["rain"]` and `"mark":[3,"Turn"]` use local timing. A mark string alone picks the midpoint. Use up to 24 marks including automatic contact and release. A scar or fracture persists through the end. See [authoring](AUTHORING.md) for native cues.

### Attach an existing ending to a new setup

```json
{
  "title":"Roof rehearsal","set":"roof","music":"drive",
  "cast":{"runner":["avery",28,1],"curse":["mire",343,-1]},
  "beats":[
    {"frames":30,"act":{"runner":["run",98]},"camera":[192,125,1.2],"mark":"Cross"},
    {"frames":20,"eye":"runner","camera":[158,128,1.39],"mark":"Focus"}
  ],
  "finale":"aftershock"
}
```

End the lead-in with runner facing right, curse 245 pixels to its right facing left, both at default scale and floor. The ending starts at the charge. The camera, sound, floor effects and poses follow the new staging. Aftershock's wounded body and portrait require Mire. For another creature start with stylized and draw its specific reaction if needed.

## Review before showing Mallow

Check silhouettes before the flash, contact with effects off if unclear, impact at speed, feet on landing and what damage remains. Keep Stride sprites through movement. Reserve extra detail for a genuine extreme close-up. Watch muted and with audio. Warn about flashes. Distinguish trials from approved references. [Visual direction](DIRECTION.md) records earlier feedback. A successful replay proves preservation, not the quality of a new scene.
