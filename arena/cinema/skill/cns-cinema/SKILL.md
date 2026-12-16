---
name: cns-cinema
description: Author, storyboard, recast, render and review original CNS pixel-art cutscenes in the local CNS STUFF project. Use for a new CNS cinematic or a revision to its timing, camera, sprite staging or effects.
---

# CNS Cinema

Mallow gives the prompt. The agent creates the assets, stages them, checks the result and makes revisions. The editor is optional. Keep routine actions and visual changes in play. Reserve cutscenes for important moments when nobody can act. Never script away a possible intervention. If the request is for a playable location or object, follow the project’s tabletop workflow and keep the cinematic renderer out of the live path. Use arena/cinema/SETS.md for side-view asset details.

Work in the CNS STUFF project. Read AGENTS.md, Mallow's latest direction and arena/cinema/FAST-START.md. On Astra Medium start from one short example in arena/cinema/scores. Read arena/cinema/DIRECTION.md for the relevant visual references and AUTHORING.md in that directory for full scene JSON. Keep the originals intact.

1. Pick roles, screen direction, anticipated contact and a visible consequence. Write a new JSON scene. Keep the shot portable by using named roles, the effect library and a common frame clock. For spatial orbits or custom art, consult arena/cinema/README.md.
2. From the project root run `node arena/cinema/direct.mjs PATH --check`, then `--board`. Inspect the actual board in local/cinema/scenes/NAME. Revise the blocking or timing if needed. Preserve earlier takes with `--name`.
3. Preview the hardest transition first with `--draft hit` or `--draft 24:64`. Beat scripts default to score-NAME output folders. Use the printed paths. Inspect motion, sound timing and review hints. Run the same command without a mode flag for a full movie when requested. Review the final export and distinguish unapproved trial designs from Mallow's chosen references. Disclose flash frames.
4. For a different role use `--cast role=watcher` or another supported look. Verify the opening and aftermath as well as contact. Use original CNS characters and events. Keep all authoring and review data private. Rendering never decides game state.
