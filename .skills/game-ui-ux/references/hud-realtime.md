# HUD for Real-Time Games

Applies to real-time action games. Menu-driven, turn-based, and collection games keep persistent state in the hub's fixed positions instead (SKILL.md §2.1).

## Information hierarchy

- **Tier 1, Survival (always visible):** health and shields, the current weapon's resource, immediate threats.
- **Tier 2, Tactical (in play, hideable):** minimap or compass, objective marker, cooldowns, party status.
- **Tier 3, Strategic (on demand only):** full map, inventory, quest log, detailed stats.

Tier 3 never occupies persistent HUD space. If everything is important, nothing is.

## Placement and adaptation

- **Conventional zones:** corners for persistent information, the centre for critical alerts, top-centre for objective or score, screen edges for spatial cues (damage direction, off-screen markers). These are learned conventions, not laws; break them only for a specific reason.
- **Safe zones:** respect TV overscan on console, and notches, Dynamic Island, and rounded corners on mobile, so edge cues never clip.
- **Context:** show elements when relevant and fade them when not (ammo while a weapon is drawn, health when damaged, objective markers when the player is off-path). A HUD that breathes with context feels intelligent.
- **Customisation:** offer HUD scale, opacity, and per-element toggles. Competitive players also expect element repositioning.

## Diegetic vs screen-space

| Approach | Strengths | Weaknesses | Best for |
| --- | --- | --- | --- |
| Diegetic (in-world) | Maximal immersion | Poor for complex data; must read at camera distance | Simple state, horror, sims |
| Screen-space | Maximal clarity and density | Less immersive | Competitive and complex games |

**Default to a hybrid:** diegetic for simple state, screen-space for complex or urgent data. Style screen-space elements in the fiction; a HUD chip shaped like the world's technology costs no clarity and buys identity.

## XR exception

In VR and AR the default reverses. Head-locked screen-space HUDs are uncomfortable and claustrophobic, so anchor UI to the world or the body (wrist, belt, a held tablet, a cockpit panel). Place text at a comfortable reading distance rather than near the face, size it by angle rather than pixels, and keep nothing pinned to the edge of vision. Follow the target platform's comfort guidelines.
