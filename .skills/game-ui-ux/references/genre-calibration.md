# Genre Calibration

The defaults in SKILL.md fit most games. These genres shift them.

| Genre | What changes |
| --- | --- |
| **Real-time action** | The HUD reference applies in full. Speed beats ceremony everywhere except milestones. |
| **Turn-based / tactics** | No HUD tiers. Persistent state lives in the hub and battle frame. Previews matter: show predicted outcomes (hit chance, damage) before commitment. Undo for uncommitted moves. |
| **Strategy / 4X / management / sim** | Dense tables, lists, and multi-panel layouts are correct (SKILL.md §1.2, "data isn't chrome"). Apply the fiction to frames, navigation, and voice. Prioritise sorting, filtering, tooltips, and hotkeys. Never strip data to look less app-like. |
| **Card / collection** | `card-games.md`, plus `economy-shop-gacha.md` if the game monetises pulls. |
| **Narrative / adventure** | Dialogue UI is the main surface (`surfaces.md`). Minimal HUD. The fiction can run deepest here. |
| **Competitive / esports** | Clarity beats fiction where they conflict: readability at speed, consistent colour meaning for teams and threats, and customisable HUDs. Consider spectator and replay UI as their own surfaces. |
| **VR / XR** | The stance reverses: world- or body-anchored UI is the default, and head-locked screen-space is the exception (`hud-realtime.md`). Pointers are lasers or direct touch, targets are large in angular size, and text is bigger than flat-screen instinct suggests. |
| **Cozy / casual mobile** | Softer shapes and warmer copy are fine, but keep the hub-and-place structure. Rounded frames earn their place through the fiction (hand-drawn edges, tags, stitching), not app defaults. Short sessions call for one-thumb play and a glanceable hub. |
| **Software-fiction games** | App conventions are diegetic; style them as that world's software (SKILL.md §1.1). |
| **Real-world loops** (habit, task, fitness, sleep) | `real-world-loops.md`. Logging speed outranks everything, and guilt mechanics are off-limits. |

Hybrids combine rows. A gacha card collector with duels and a real-world task economy reads `card-games.md`, `economy-shop-gacha.md`, and `real-world-loops.md`. Where they conflict, the real-world loop's no-guilt and no-pressure rules win.

**Badge budget by genre:** SKILL.md §9's one-badge default fits focused single-player games. Live-service games with events, seasons, and mail budget badges per surface instead — with a hard game-wide total, and every badge still tied to something the player already values.
