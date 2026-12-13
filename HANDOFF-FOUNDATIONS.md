# CNS Engine · Foundations handoff

**Private to Mallow and the next builder · 11 December 2026 · Production paused**

## Start here

Mallow's last request, verbatim

> Actually i think we need better undlying bones, can you make a handoff for stuff like that instead and pause this work?

A handoff means fresh context. The requested deliverable was this handoff. There is no approved rewrite or agreement yet on which foundations are weakest. Leave the linked encounters paused. First read AGENTS.md, respond to Mallow's actual concerns and discuss a concrete example before a major revision. Wait for his confirmation on decisions that change play. Don't treat this document, the older plan, or the archived Claude prompt as new authorization.

Suggested opening for a new chat

> I’ve read the handoff. My first test would be to put a new shelf in a second room, take one of its three books, throw it at a spot or a curse, and undo the whole action. That checks how rooms, objects, rulings, animation and player visibility fit together. Is that the foundation you mean, or are you more concerned with how the whole scene looks, how you prepare a session, or something else?

## What Mallow actually said

These excerpts are from the conversation after the original handoff. The latest clarifications take priority.

- “think about this as a, um, you know how a lot of times there'll be tabletop maps where like on the table at the end we use it and character figures to visualize what's going on?” Movement measures space in two dimensions. Players can share a square. Moving one figure must never reshuffle another. The old 0–6 Line was for verbal play.
- “Id prefer to scale movement with agility, like it already is” Use a grid, free exploration, Agility-scaled combat movement and concealed unexplored rooms. The current five feet per cell and four plus Agility per Silver are trial values.
- “The whole point of this is to assist DMing.” Discord carries dialogue. Players supply their dice. Mallow approves, revises or rejects suggestions. A strong character and a weaker one can get the same partial result from different rolls. A chip, a hole to peek through and a walkable breach have distinct consequences.
- “I dont like that it makes you "chosoe a viable target first", like what does that mean for half of the stuff.” Self, scenery, areas and objects have to work without a hostile figure. Don't require a form full of damage and animation settings to describe an action.
- “I assumed the visual was for overal visuals, not the individual characters...” and “the difference between this stuff is so minimal I legitamtely cant tell the difference.” Compare complete rooms at Discord scale with different lighting, framing, materials, movement and impact. The three hair variants did not answer this. No variant was selected.
- “I also, if I send you a long message like the last one, I want a response to that fucking message.” Answer the substance before starting work. Explain what you understood, identify your own assumptions, and ask about consequential uncertainty.

All visuals stay code-drawn, animated, pixelated and truly overhead. Objects should have enough state for a future side inspection of the same scene. Keep original characters and techniques data-driven. No special branches for a student. No portrait or illustrated asset pipeline.

## Actual checkpoint

The repository root is the folder containing this file. In the private archive, original/HANDOFF.md and original/prototype/index.html are historical references from Mallow's supplied archive. Read section 1 for the original words. Later conversation supersedes earlier interpretations. The original PROMPT.md is intentionally omitted.

Use Node 24 or newer. No package install is needed. From the root run `node --test`, then `node serve.mjs` and open http://127.0.0.1:4186/ if it isn't already running. The handoff check passed 56 tests. Those tests cover the existing rehearsal, not the two unfinished files. The workspace had untracked source files. Do not rely on Git to recover them. The private ZIP is a snapshot.

- The playable Kōbe Annex has Aki, Avery and a practice curse, a fixed 23 × 15 map, rooms, props, concealment, movement, initiative, rolls, Punch, Inspect, Throw, door braces, wall checks, replay, undo and 2× close-up. README.md contains a walkthrough. Reload loses the session. CNS-rehearsal.gif is a staged sample using the renderer.
- /#visual-tests shows a narrow character and timing comparison. /#stage is the same-browser pixel mirror for Discord. Share only the pop-out. The DM tab, source files, private demo, handoff and archive are private. No authenticated remote player seats exist.
- Local runs shortcuts or a manual cue. A label or generic ring does not implement a new mechanic. Codex and API are separate explicit draft paths. The last builder verified CLI ChatGPT login and simulated responses, not a live model ruling. Do not promise live results or spend usage for a test without Mallow's direction. No key is included. A future local model is optional. Notion stays read-only. SOURCES.md is the private ledger. Recheck relevant pages before changing rules.
- arena/mission.mjs and arena/night.mjs are **unfinished, untested drafts** in their original locations. Neither is imported by the playable build or enabled in serve.mjs. No mission controls, scene transition or working chase are available. Don't add them to the server allowlist just to demonstrate progress. Review secrecy first. Previous progress messages described draft logic, not playable integration.

## Engineering diagnosis and suggested sequence

These are builder recommendations for discussion. Mallow has not selected a solution. Preserve useful code and characterize behavior before changing it.

| Boundary | Evidence to inspect | Small proof of improvement |
| --- | --- | --- |
| World data | arena/court.mjs builds one map with fixed width, room IDs and coordinates. arena/render.mjs duplicates map knowledge in room labels, stairs and the ominous cue. | Load two different floor plans without editing the renderer. Door, light, shelf, wall and reveal geometry come from scene data. |
| Interaction | arena/fight.mjs handles both legacy and grid play. scenePlan uses the actor as a stand-in target. Object throws decrement a stack, and emptying a shelf can remove solidity. | Give fixtures, contents and held objects distinct identities. An empty shelf stays in place. Aim at self, figure, object, wall or location explicitly. |
| Rulings | arena/advice.mjs, host/referee.mjs, host/plan.mjs and arena/panel.mjs split inference, editing and execution. Conditions can be plain text. | Local, manual and model suggestions produce the same validated proposal. Resolve dice and DM overrides on a copy. Commit once. Reject stale drafts. A failed check cannot apply the success effect. |
| State and playback | arena/panel.mjs owns mutable session, DOM, input, history and animation timing. arena/render.mjs has reusable pose and effect code. | An approved action emits a durable result and timed visual events. Replay never charges again. Undo and save/reload restore positions, contents, rolls, damage, visibility and resources. |
| Privacy | serve.mjs serves a local allowlist. The mirror currently receives pixels. The DM browser still owns the rehearsal state. | Before networking, keep secrets and unrevealed content on the host. Validate player projections, draft inputs, replay, labels, motion and camera at every step. Never ship a full secret scene and hide it with CSS. |
| Rules | core/ and content/ contain tested mechanics and two kits. host/desk.mjs and demo.mjs exercise private interventions separately. | Keep the existing tests. Check Sin's partial restriction and Lloyd's guardian with Mallow before treating trial rulings as canon. See DECISIONS.md. |

**Recommended first playable checkpoint, if approved.** In a second room, take one book, hold it, then throw it across a doorway. Show the reach, pickup, travel, miss or contact and landing. Verify two books remain and the shelf still blocks passage. Cancel before approval, then try a real roll, undo, replay and reload. Check the player pop-out before and after each reveal. Repeat with a different portable item to catch one-off code. Test one unexpected description and one partial wall result. Show the complete DM and player views, report limitations and pause for feedback.

## Parked production idea

Mallow chose “Both as shorter linked encounters” before requesting the pause. The idea is an abandoned building with a DM-triggered ambush leading into a car pursuit. Keep the stronger curse following the car, keep moving and divert it away from civilians. Prepared set pieces should support improvisation. The dispatch ledger, keys, four junctions, routes, scores and bonuses in the draft are builder inventions. No chase mechanics or balance values were approved. Revisit only after the foundations conversation.
