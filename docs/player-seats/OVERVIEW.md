# Player screens · what they are, what they should be

Private planning note, 13 December 2026. Mallow's own direction comes from the Discord announcement, the solo roadmap and his answers in chat. Items marked **proposed** are the builder's suggestions and still need his decision.

## What a player screen is today

A page at `/play` on the local CNS server. The player picks a character and sees:

- **Only what that character knows.** Rooms they have seen show their current contents. Rooms whose layout they know show a dim outline with the room's name. Everything else is dark.
- **Per-character reveals.** Opening a door reveals the room only to characters with a line of sight through the opening. The DM can show or hide any room for one character.
- **Saved knowledge.** Layout knowledge is stored per character on Mallow's computer and survives restarts.
- **Pocket figures, the same as the DM board and the Discord stage.**
- **No secrets.** The full map, hidden figures, the DM log and other characters' knowledge never leave the host.

It only works on Mallow's computer.

## What it should be

In Mallow's words, the goal is a session that goes "only better, not differently". Each player has their own screen, like an MMO, while the DM keeps "complete rule" and players keep their spontaneity. In practice that means:

1. **Players act from their own screen**, and the DM approves anything that matters.
2. **Players roll their own dice.** "Its part of the fun."
3. **Each character has a personal view** of their sheet, their knowledge and their situation.
4. **It works on a phone from a Discord link**, with tap, drag and type controls. Audio is mostly optional.
5. **It never slows the table down.** "I don't want to wait five minutes."

## Built (13 December 2026)

| Tool | What the player does | What the DM does |
|---|---|---|
| **Move** | Drag your figure. A ghost follows with pixel footprints. Drag back to rewind, then release to send. | Every move waits for **Approve** or **Decline**, with the route shown in amber on the DM map. |
| **Act** | Type what you want to do: "I throw the book at the curse." | The request appears in the DM window. **Rule…** loads it into the existing ruling tools with that character selected. **Dismiss** drops it. |
| **Dice** | Tap d4–d20 or d100. The server rolls, so nobody can fake a result. | Every roll appears in the DM window and the session log. The DM decides what it means. |
| **Card** | See your own HP, CE, AC, tokens, conditions, held items and movement speed. | Edits the sheet as before. Players never see other characters' cards. |

## Everything we might want to add

**Soon: makes the table usable with friends**

- **Remote access.** Put the site online with invite links per character, so a phone in another house can join. This needs hosting or a tunnel, sign-in and reconnect handling.
- **Combat turn view.** Initiative order, whose turn it is, the active player's movement range on their own screen, and an "it's your turn" cue.
- **DM roll requests.** The DM asks "Avery, roll Physical DC 15". The player's screen shows a single big button, and the result goes straight into the open ruling.
- **"Wait for DM" holds.** The DM freezes one or more players' input while resolving something. Mallow leaned toward everyone waiting during one interaction.
- **The black waiting screen** from the Breach design, for a separated character.

**Next: makes each player's view richer**

- **Knowledge journal.** Facts the DM grants to one character, such as "The fifth floor is a research facility", kept across sessions.
- **Technique list on the card.** Move names, costs and reach, read from the shareable technique sheets.
- **Ping or point.** Tap a square to mark it for the DM: "I look at this".
- **Item interactions.** Tap a shelf next to you to ask to take a book. This feeds the same DM approval queue.
- **Doorway pace.** Walk or run through a door, which changes whether the character can stop. This follows the roadmap's doorway trials.

**Later: presentation and scale**

- **Cutscenes delivered per seat**, using the Breach 07 two-perspective approach, plus a player "pause!" button for interventions.
- **Side view inspection** of the same objects, such as the three books on a shelf.
- **City-scale and multi-floor views** for special-grade fights.
- **Optional AI drafts** of a player's typed action for the DM, never applied without approval.
- **Phone polish.** Bigger touch targets, haptics on dice, and checks that voice chat audio survives switching apps. That last one is an open concern from playtest feedback.

## Boundaries that stay

The DM approves anything consequential. A player's request never changes HP, CE or the scene by itself. Server dice only record a number. Hidden information stays on the host. Notion stays read-only, and live AI calls stay opt-in.
