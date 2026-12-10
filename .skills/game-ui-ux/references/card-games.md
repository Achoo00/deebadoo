# Card Games: Cards, Collections, Deck Building, Duels

## The card is the game's most repeated object

Design the card frame right after the tokens. It appears on every screen, so it carries the visual identity more than any menu does.

- **Hierarchy:** art, then name, then cost, then type, then rules text, then set and rarity.
- **Rarity:** shown by frame, foil, and motion, never only by a text label or colour (SKILL.md §6).
- **Three sizes:** design the card at each size explicitly.
  - Thumbnail (collection grid): art, cost, and rarity treatment readable.
  - In-hand (duel): cost and key stats readable.
  - Inspect (zoomed): everything, including full rules text and keyword explanations.
- **Inspect controls:** hold or long-press on touch, right-click or hover-delay on mouse, a dedicated button on controller. Inspecting never commits an action.
- **Keywords:** bold, with a tap or focus that explains them in place. Players should never leave the duel to learn a keyword.

## Collection (the Archive)

- **Denominator:** the collection shows every card, with silhouettes for unowned ones and completion per set (SKILL.md §2.3).
- **Filters at v1:** cost, type, rarity, set, owned/unowned, new. Saved filter presets help heavy collectors.
- **Variants:** alternate arts and foils group under one entry with a variant count, rather than flooding the grid.
- **Newness:** new cards are marked until viewed. Per-card marks inside the collection are free; only the "new cards waiting" indicator on the collection's entrance counts against the game-wide badge budget (SKILL.md §9).

## Deck builder (working surface)

- **Layout:** two panes, collection on one side and deck list on the other, with drag on pointer and a single-press add on controller and touch.
- **Live readouts:** card count, cost curve, and legality status. When an addition is rejected, say why ("max 3 copies").
- **Persistence:** drafts save automatically, and decks can be copied, renamed, and shared as codes.
- **No ceremony here:** fast, dense, quiet.

## The duel board

- **Glance test:** whose turn it is, the phase, both life totals, and both resource pools sit in fixed positions and can be read in one glance.
- **Zones:** your hand is fanned at the bottom and the opponent's hand back at the top. Deck, discard, and other zones are distinct shapes, with counts on them.
- **Response chain:** when effects respond to effects, show the chain as a visible stack that resolves one link at a time. *Yu-Gi-Oh! Master Duel*'s chain display is a good reference point.
- **Targeting:**
  - Highlight only legal targets.
  - Draw an arrow from the source to the target.
  - Allow cancelling until the target is confirmed.
- **Opponent turns:** the opponent's actions (AI or human) get a short readable beat. The card is shown, then it resolves, so the player can follow what happened.
- **Pace controls:** an animation speed setting, auto-pass with optional stops at chosen phases, and a full game log.
- **Timers:** visible but calm, becoming urgent only in the last stretch. Offer a timer extension or untimed play in non-ranked modes for accessibility.
- **Mechanical feel:** turn changes, attacks, and lethal damage scale their feedback by significance (SKILL.md §5.3). The final blow is a reward surface; routine plays are not.

## Simulator vs player-versus-player

- **Against AI (duel simulator):** allow undo of uncommitted actions, speed-up, a sandbox or practice mode, and puzzle scenarios that double as onboarding (SKILL.md §7, rung 3).
- **Against players:** include concede, emote mute, report, and a reconnect flow. Whether collection power should matter in PvP (formats, power-capped modes) is a design decision to surface.

## After the duel

The result screen is a reward surface for wins and a calm failure screen for losses (what happened, why, what to try; SKILL.md §5.4). Rematch and return-to-hub are always one press away.
