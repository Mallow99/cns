# Rules ledger | private, 11 December 2026

This index belongs to the DM. Do not distribute it to players. Notion was read only. This reset rechecked [REDONE](https://app.notion.com/p/3e9e7829261d81ecaed6e8f8e649f62f), [Rules](https://app.notion.com/p/3e9e7829261d812a95c0d6ec921a9c87), the linked rules, creation and season pages, the CT database schema and all current student stats and shareable CTs. Only checked mechanics are transcribed. Recheck the linked page before a balance change. A draft supplies context where compatible with a decided sheet. The public rules and specific shareable moves take precedence over the prototype and design examples.

## Evidence by module

| Pages reviewed | Implemented here | Later work |
| --- | --- | --- |
| [Quick Reference](https://app.notion.com/p/3e9e7829261d81338160cd8653069a96), [Basic Combat](https://app.notion.com/p/3e9e7829261d81be8dfee621baec4c1c) | Token trades, explicit bank denominations, attack and confirm, dirty crits, Zone, Line, impact prompts and down/death | Multiplayer timing, simultaneous challenge damage and wall collision playback |
| [Cursed Energy and RCT](https://app.notion.com/p/3e9e7829261d81c6a3d8d4f0c235f8fa), [Races](https://app.notion.com/p/3e9e7829261d81f0b03ce95e551dbe6b) | Costs, upkeep, Wavering, contests, breather, self/Output healing and curse regeneration | Between-fight recovery and remaining race grants |
| [Character Creation](https://app.notion.com/p/3e9e7829261d8161b560fa7be93a55c0), [Stats](https://app.notion.com/p/3e9e7829261d8129ae92ca95fe1f8408), [Traits](https://app.notion.com/p/3e9e7829261d81f4aa2cf08e3f1e598d), [Character Sheet](https://app.notion.com/p/3e9e7829261d814dbbb2f2cdf37ebc33) | Sheet construction, early tiers, partial and complete physical restriction, initial Sparks threshold and AC trait | Wheels, campaign-specific traits, acquisition and stacking |
| [Cursed Tools](https://app.notion.com/p/3e9e7829261d810881b6d9bf34bf6175) | Basic tool dice, direct/ranged eligibility, swap and optional hit modifier | Item-specific effects, special dice, extra granted resources and bonding |
| [Advanced Combat](https://app.notion.com/p/3e9e7829261d816ea387cc7fe5aceaca), [Domains](https://app.notion.com/p/3e9e7829261d8194b595d215994cf42f), [Awakenings and Progression](https://app.notion.com/p/3e9e7829261d81e78f19da198c75a2d1) | Focus bands, closed/open sensing, burnout clearance, Brink prompt and Heavy gate | Domain/counter lifecycle, vows, progression, chants and automatic awakening resolution |
| [Season Rules](https://app.notion.com/p/3e9e7829261d8183891bc5893e7acb47), [Season 1](https://app.notion.com/p/3e9e7829261d812ca5efe831ac67bf81) | No automatic season overlay for the Kobe prelude | Colony travel, points, inactivity and rule changes |

All ten Character Details sections under [the private hub](https://app.notion.com/p/428e7829261d8179a27ef2f6ce4d9bdb) were checked. See host/prelude.mjs for the mechanical subset. Ghost, Rin, Violet and Lloyd have unallocated rolls. Sin awaits a full reroll. Sin and Lloyd have no shareable CT subpage. The rehearsal uses two reviewed move sets and training stats. Student folders, private notes, backstories and guardian state stay outside served files.

| Reviewed shareable page | Gate |
| --- | --- |
| [Watcher — Red Ruin](https://app.notion.com/p/428e7829261d8141a3c1ec97f75bd7e9) | M2 design mapped |
| [Ghost — Miasma](https://app.notion.com/p/428e7829261d816b9832f0f47e283639) | M2 design mapped |
| [Blah — Beast Graft](https://app.notion.com/p/428e7829261d81b4b5f7c7572a7a6413) | M3 design mapped |
| [Arthur Nise — Tool Manipulation](https://app.notion.com/p/428e7829261d81029c56c6e3272cfa3b) | M2 design mapped |
| [Rin Kurosawa — Poltergeist & New Shadow Style](https://app.notion.com/p/428e7829261d81029552ff720831f792) | M3 design mapped |
| [Avery — Black Pitch](https://app.notion.com/p/428e7829261d81d4b570d461e1188c60) | M0 combat data |
| [Violet — Bloodhound](https://app.notion.com/p/428e7829261d818b8a01f2ff66769af0) | M3 design mapped |
| [Aki — Phlogiston](https://app.notion.com/p/428e7829261d816abd9ac2be8d1fdd35) | M0 combat data |

## Decisions, interpretations and small adaptations

- The [prelude stat draft](https://app.notion.com/p/404e7829261d81428f96d0fea5c14748) agrees with the filled sheets. Use HP 70/80/90, punch d7/d8/d9, Agility 0 SSC and AC 8, Mind 0 DC 19. Never promote a sheet from school rank alone. Complete physical restriction has no Manip roll, so an unprovided grade for a contest needs adjudication.
- **Sin** uses the partial package in Traits and the [1999 draft](https://app.notion.com/p/405e7829261d81ff85abcbe1b53969ae) for early raised dice d8/d9/d10. The sheet explicitly removes CT. Keep Agility tokens, +1 AC, one pool down, barriers and tool access. Basic Combat says HR cannot Flash, yet the same page gives a Thin refund and Traits names the prohibition under complete HR. Use CE capacity as the divider. Partial can Flash even at zero current CE. Complete has no CE and never Wavers. This is a reversible interpretation pending final 1999 math.
- **Guardian** follows the [private concept](https://app.notion.com/p/406e7829261d816e9864c650ef81da0c), with an illustrative training sheet only, pending Mallow's call. Special Grade gives 240 HP and d25. Agility 4 gives GSS, AC 12 and +4 initiative. Mind 4 gives DC 11. Rolled Deep shifts to Vast for a curse, 80 CE. Strong enough to intervene, exposed to focused attacks and limited by its own bank. Danger, provocation and a plea offer a choice. A protective substitution uses one banked gold before a strike, no extra CE and the protector's AC. It takes the entire hit if it lands. This is an editable encounter ruling. No invented secret attacks. No standing drain or shared resource. A hidden prior turn supplies the demo bank. The ward's 2/3/2 order is illustrative only.
- **Building grid.** Mallow superseded the Line for the visual table. Trial scale, movement, sight and improvised difficulty are described in README.md. The old one-dimensional drills remain regression fixtures only.
- **Timing** trades on the active turn, including at banking. A reaction consumes the banked denomination as held, with no off-turn exchange. Unspent bank expires at the next start. A depleted actor immediately drops sustains. Turn windows are DM-supplied at M0. A quiet turn counts at its end. A downed actor tracks zero for subsequent healing, after the overkill test.
- **Fuel** uses enemy CE actually removed. Keep separate expiry lots capped together at max CE. Spend oldest first by default, up to cost minus one, or specify a smaller spend. Unused lots last through the owner's next turn. Friendly targets suffer the burn without supplying fuel. Backburn clears props explicitly tagged as eligible. DM decides ambiguous barriers. Positive-energy extinguishing and free utility stay narrative.
- **Pitch** uses liquid patches for attacks and one hold per patch. Set patches free capacity. Releasing or leaving range hardens a hold. Halved damage rounds down. Shell is keyed to the next hit attempt from that attacker and cracks on a miss. Resolve that attack immediately. A set wall occupies an empty spot. A day of story time is a DM cleanup call.
- **Scope** is the first two combat definitions and reusable rules. Some unresolved choices return private prompts. Treat prompted previews as provisional until the DM decides. The assisted tabletop workflow is designed in ARCHITECTURE.md, with gates in PLAN.md.

## Prototype review

Read HANDOFF.md in full. Section 1 governs the visual design and interaction goals. Inspected the supplied prototype in Chrome at rest and during an improvised swarm attack. Adapted the prototype's local-coordinate drawing functions and seeded courtyard in arena/actors.mjs and arena/court.mjs. Removed the old camera and illustrated character code. No Claude bridge or model calls run here.

## Regression map

- test/combat.test.mjs covers Stats, Quick Reference, Traits, Races, Basic Combat, impact and healing.
- test/techniques.test.mjs and test/surface.test.mjs cover the two CT sheets, grade ladders, depletion, reactive timing, walls and blocked browser paths.
- test/desk.test.mjs covers the generic private bond policy, independent costs, refusal, override, undo and output filtering. These are trial policies, not published CNS rules.
- test/arena.test.mjs and test/phase1.test.mjs cover the playable fixture, extra Notion boundaries, procedural appearance, animation composition, disclosure and replacement definitions.
