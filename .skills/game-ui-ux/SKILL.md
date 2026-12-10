---
name: game-ui-ux
description: "Design, review, or build game UI and UX that feels like a place the player is inside rather than an app: interface fiction, title screens, hubs and main menus, pause menus, HUDs, inventory and collection screens, card games and duel boards, gacha pulls and reward reveals, shops and banners, dialogue boxes, tooltips, onboarding, feedback and juice, visual identity tokens, and game accessibility. Use this whenever the user works on any screen, menu, HUD, or interface for a game, whether in a design doc, a mockup, or code (Unity, Godot, Unreal, HTML/canvas, React), even if they only say 'my game looks like a website', 'make this menu feel better', 'design the health bar' or 'how should the reveal work'. Also use for gamified apps built on game mechanics (collection, pulls, quests, streaks), such as habit, task, or fitness games where real-life actions earn in-game rewards. Not for ordinary web or product UI with no game layer."
metadata:
  tags: "game-design, ui-ux, hud-design, diegetic-ui, onboarding-ui, game-feel, visual-identity, game-accessibility"
  depth: "Deepest on collection/card games, gacha economies, and real-world-loop (habit/task/fitness) games; lighter on narrative games."
---

# Game UI/UX: Places, Not Pages

A game interface is a place the player is inside, not a tool the player operates. Apps are *used*; games are *inhabited*. The moment a screen reads as a web page (header, nav bar, content area, form), the spell breaks.

Stance: **diegetic where it's cheap, screen-space where it's complex, fiction-styled always.** Some genres adjust this (`references/genre-calibration.md`).

**Escape hatch.** These rules are defaults, not law. Where one conflicts with accessibility or the user's explicit brief, the brief and accessibility win: flag the conflict instead of arguing with it. Where the user hasn't settled something this skill treats as a game-design decision (economy, monetisation, scope, how real-world actions are verified), surface it as an open decision rather than silently making it.

**Numbers convention.** Numbers in this package are the author's defaults unless a line cites a platform or accessibility standard (WCAG, Apple HIG, Material, Xbox Accessibility Guidelines). Treat cited standards as hard constraints and defaults as starting points to calibrate, not as findings.

## 0. Workflow

### Pick the scope first

Most requests are not full specs. Match the output to the ask:

| Scope | Looks like | Deliver |
| --- | --- | --- |
| **Quick** | One screen, component, or question ("make my inventory less spreadsheet-y", "how should the pull reveal work?") | A direct design answer that applies the relevant rules. Cite rule numbers only where they help. No token table unless colour or type is the question. |
| **Build** | Working UI in code or an engine | Read `references/implementation.md`, then build it. The rules live in the code; add a short note of assumptions, not a spec document. |
| **Review** | Critique of a build, screenshot, or mockup | Extract the implicit fiction and tokens, then run §10 against the build plus **every reference the routing table selects for this game**, and report **only failures and N/As**, grouped by rule, highest impact first. |
| **Full spec** | Greenfield game, or several screens designed together | The production order and skeleton below. |

When torn between two sizes, deliver the smaller and offer the larger.

### Context gate

Anchor every design to three constraints. If the brief omits them, state your assumptions in one line at the top; ask only when a wrong guess would waste a full spec.

1. **Genre and core loop**: real-time action, turn-based/tactics, strategy/management, card/collection, narrative, competitive, VR/XR, cozy/casual, or a real-world loop (habit, task, fitness). Check `references/genre-calibration.md` for that genre, because some genres reverse defaults in this file.
2. **Primary platform and input**: controller, keyboard and mouse, touch, XR, or cross-platform (drives §8, and the input portions of §6 / `references/accessibility.md`).
3. **World tone and materials**: what the world is physically made of (drives §1.1 and §3).

### Which references to read

| If the game has… | Read |
| --- | --- |
| Any genre (always, first) | `references/genre-calibration.md` |
| Code to write or an engine to build in | `references/implementation.md` |
| A real-time HUD | `references/hud-realtime.md` |
| A shop, premium currency, gacha, or loot packs | `references/economy-shop-gacha.md` |
| Cards: collection, deck building, or duels | `references/card-games.md` |
| Rewards earned from real-life actions | `references/real-world-loops.md` |
| Title, loading, dialogue, tooltips, multiplayer, saves, or online error states | `references/surfaces.md` |
| Any accessibility question, or any Full spec | `references/accessibility.md` |
| A Full spec, or the user asks what good looks like | `references/examples.md` |

Read only what applies.

### Full spec: production order

1. **State the fiction** (§1.1) in one sentence.
2. **Fill the token table** (§3).
3. **Inventory every screen**, classifying each as a working surface, a reward surface (§1.4), or an ambient/system surface (title, dialogue, loading, errors — these follow `references/surfaces.md`; neither the ceremony rules nor the working-surface density rules apply to them), with its role in the fiction.
4. **Design the hub first** (§2.1), then working surfaces, then reward surfaces.
5. **Run the App-Smell Test (§1.2) and the §10 checklist** on every screen. Report failures and N/As with reasons, then one line saying everything else passes.

Skeleton:

1. Context and assumptions
2. Interface fiction
3. Token table
4. Screen inventory (screen, surface type — working / reward / ambient-system — five-word fiction role)
5. Screen-by-screen specs: centre of action, primary action, states (populated / empty / locked / failure / offline where relevant), motion and audio, input and accessibility
6. Open decisions (economy, monetisation, and scope questions, surfaced rather than decided)
7. Checklist exceptions

## 1. The Mindset

### 1.1 The Fiction Test

Every game UI needs an **interface fiction**, a one-sentence answer to "what *is* this screen, inside the world?" There are three kinds:

- **Diegetic**: the UI is an object in the world. *Honkai: Star Rail*'s menu is the character's phone; *Dead Space* puts health on the character's spine; *Arknights*' UI is an operations terminal, so characters are personnel files.
- **Thematic**: the UI is styled as an artefact of the world without literally existing in it. *Genshin Impact*'s parchment-and-gilt journal; *Persona 5*'s pop-art panels; *Hades*' carved underworld stone.
- **Software**: the player uses a computer inside the story (*Hypnospace Outlaw*, *Her Story*, *Emily Is Away*). App conventions are the fiction here; style them as *that* world's software (see §1.2).

Write the fiction at the top of any spec. Every screen must be describable in its language. Settings, legal, consent, and account screens are exempt from the fiction requirement, because clarity wins there, but they keep the shape language and type (§2.4).

### 1.2 The App-Smell Test

Count the app traits in a screen's **chrome and navigation**:

- A top navigation bar with the product's sections as text links
- Rounded-rectangle cards with a title, a subtitle, and a chevron
- A dashboard summarising everything at equal visual weight
- Label-above-input forms, dropdowns, "Save" buttons
- Hamburger menus, breadcrumbs, pagination, browser-style tabs
- Buttons that name the UI ("Submit", "View details") instead of the action ("SUMMON", "EMBARK")
- Empty states that say "No data yet" instead of showing the place, empty
- A primary screen built as a grid of equal tiles

**Scoring (also used in §10):** 0–1 traits passes, 2 means fix before shipping, 3+ means redesign.

**Calibration:**

- **Data isn't chrome.** Strategy, management, and sim games legitimately run on dense tables; *Football Manager* is a spreadsheet because the spreadsheet is the game. Score the frame, navigation, and voice around the data, never the data's density.
- **Software fiction flips the test.** When the fiction is a computer, app traits are diegetic. Score whether they look like that world's software rather than a modern web app.
- **Real input may be a form.** Logging a real-life task or naming a character needs a text field. Keep it minimal, fast, and fiction-styled rather than disguising it as something else.

The opposite of app-smell: a hub you *return to* rather than a home page you *land on*; navigation that feels like *going somewhere*; a primary screen with a centre of action, not a grid of equals.

### 1.3 Verbs Over Nouns

Apps organise by noun (Profile, Inventory, Settings, Store). Games organise by verb and place (Duel, Summon, Archive, Camp). Name screens for what the player *does* or *where they are*, and let button labels carry the fantasy. Microcopy is visual identity: ration exclamation marks, and strip system-speak ("successfully completed") from working surfaces.

### 1.4 Ceremony vs Silence

Games deliberately split their screens into two speeds:

- **Working surfaces** (inventory, deck building, task logging, skill trees, settings): fast, dense, quiet. Transitions run under ~300 ms with minimal animation, and the layout favours experts.
- **Reward surfaces** (rare pulls, boss wins, level-ups, major unlocks): slow down on purpose with a staged, full-screen reveal and sound. The delay *is* the reward.

Scale ceremony to frequency. Milestone and rare rewards earn the staged reveal; routine rewards (common drops, currency ticks, daily claims) get a non-blocking burst or toast that never stalls input. Every full-screen ceremony is skippable with an instant mode, and results are committed before the animation plays, so skipping never costs anything. Never put ceremony on a working surface: players reliably resent unskippable spectacle on repeat actions.

### 1.5 The World Persists

In an app, screens replace each other. In a game, the world is *behind* the UI: panels open over a dimmed, still-breathing scene, closing returns the player to the same spot, and the hub has idle life. Even a 2D or browser game keeps a persistent stage and never hard-cuts to a blank page. The player should always be able to answer "where am I?" without reading anything.

## 2. Screens and "Menus" (That Aren't)

### 2.1 The Hub Rule

The primary screen is a **hub, a place with a centre of action**, not a menu of destinations:

- One hero element (the character, the camp, the featured banner, today's quest) holds the visual centre. Destinations sit *around* it, subordinate to it. **Centre of action, defined:** the element a screenshot's eye lands on first. Test: show the screen for two seconds — if you can't name that element, the screen doesn't have one.
- At most 4–5 destinations, presented as locations or actions in the fiction rather than a nav list.
- Persistent state (currencies, level, progress) sits in fixed positions that **never move between versions**. Muscle memory is a feature; a reshuffled menu is a regression, however much prettier.
- The hub reflects what the player *did*: progress visibly changes the place.

### 2.2 Depth, Speed, Pause

- Nothing is more than 3 levels deep. The most common action takes the fewest inputs and gets default focus.
- Every screen has a visible, consistent way back. Never trap the player.
- Transitions are directional: forward goes deeper, back returns. A transition that teaches the spatial model is worth more than a fade.
- Pause is sacred: one press in, one press out, Resume as the default option, and the world visibly freezes. No promotions or news in the pause menu. In online games where the world can't freeze, say so plainly ("the match continues") instead of implying a pause.

### 2.3 Lists, Grids, Collections

This is where games most often relapse into app-think (a spreadsheet with icons):

- Present collections as **sets with a denominator**: silhouettes for the missing, completion visible at a glance. A grid of owned-only items is a warehouse; a grid with ghosts is a quest.
- **Locked states explain themselves.** Never show an unexplained grey padlock. Say *what* unlocks the item and *where* to earn it, in the fiction's voice.
- Filters, sort, and search ship with the feature in v1. Collections outgrowing their filters are a recurring quality-of-life complaint in live games.
- Rarity is shown by *frame and treatment* (richer frame, more foil, more motion as rarity climbs), not text labels.
- Detail views are *stages*, not pages: the item large, lit, and centred, with stats as dossier fields around it.

Shops, banners, and pulls: `references/economy-shop-gacha.md`. Card collections and deck builders: `references/card-games.md`.

### 2.4 Settings Are Machinery

Settings are where app conventions are *correct*, because clarity beats flavour (this is §1.1's exemption in practice). Still, style them as the fiction's machine room (terminal bay, engine room, field manual) and cover video, audio, controls, and accessibility. The two non-obvious rules: **keep them one level from pause**, and **if a player has to search the web to find a setting, the menu has failed.**

## 3. Visual Identity: Tokens, Not Vibes

Selection procedure:

1. **Derive the palette from the fiction.** Name the world's materials and light (arena glass and gold, paper and ink, CRT phosphor, watercolour on rag paper) and sample from *that*, not from a trending palette.
2. **Give each accent exactly one job** and write the job in the table. A colour with two jobs means nothing.
3. **Pick one shape language** (chamfered, rounded, hand-drawn, pixel-stepped, jagged) and use it on every frame, button, and chip. Mixed geometry is the fastest tell of an assembled app. **Size frames to content, never to fixed widths**, because shaped containers clip when text scales (§6) or expands 30–40% in localization.
4. **Pick one display face and one body face.** Display for labels, headings, and numbers; body for sentences. Never set sentences in the display face.
5. **Choose one signature motif** (a shape, marker, or gauge style) and repeat it across unrelated screens until it reads as the game's mark.

Fill this table:

| Token | Job | Value |
| --- | --- | --- |
| `ground` | The stage behind everything | |
| `panel` | Frames, cards, overlays | |
| `system` | Selection, focus, links | |
| `accent` | Primary actions and top rarity **only** | |
| `danger` | Irreversible actions and real hazards **only** (never lapse guilt, §5.4) | |
| `text` / `muted` | Body / secondary | |
| Rarity ladder | Reward items only, never chrome | |
| Shape | One geometry everywhere, content-sized | |
| Type | Display / body | |
| Motif | Signature mark | |

The token names are engine-neutral. In code they become CSS custom properties, USS variables, a Godot Theme, or a UMG style asset (`references/implementation.md`).

**Derive values fresh for every game.** The palettes in `references/examples.md` illustrate the procedure; they are not defaults. If a game ends up navy and gold with chamfered corners, it should have arrived there from its own fiction. For the display face, avoid typefaces best known from software products (Inter, Roboto, SF and similar). A neutral body face is fine where readability needs it.

Rules that bind the table:

- Ration the prestige colour hardest. If it's on every button, the top rarity feels ordinary.
- Set stats in tabular numerals so counts never jitter.
- Seasonal and event reskins change the *scenery* (weather, lighting, a framed event treatment), never the layout, positions, or colour meanings.

## 4. HUD (real-time games only)

Use three tiers. **Survival** (health, current resource, immediate threats) is always visible. **Tactical** (minimap, objective, cooldowns) is visible in play and hideable. **Strategic** (map, inventory, quest log) is on demand only and never occupies persistent space.

Placement, safe zones, contextual fading, diegetic vs screen-space, and XR: `references/hud-realtime.md`. Turn-based and menu-driven games follow §2.1 for persistent state.

## 5. Feedback, Juice, and Reward Dramaturgy

### 5.1 The Feedback Stack and Irreversible Actions

Every meaningful action fires layered feedback: **visual** (animation, UI change), **audio** (effect, sting), **haptic** (where available), and **systemic** (the state actually changed). A state change with no sensory echo feels broken even when it worked.

**Match friction to consequence.** Routine actions execute on a single press. Irreversible or high-cost actions (dismantling rare items, spending premium currency, overwriting a save, abandoning a run) get proportional friction: a hold-to-confirm gauge (with a toggle alternative, §6) or an in-fiction verification step. Never use generic "Are you sure? [Yes/No]" spam for everyday choices.

### 5.2 Rarity Before Identity

Reveals follow a grammar players already know: telegraph *how good* before showing *what* (the shooting star that turns gold, the pack edge that glows violet), then reveal. Escalate by rarity: commons are instant, rares get a flourish, and the top tier gets slow motion, a colour wash, and a fanfare, with a held beat before the flip. Full pull flow: `references/economy-shop-gacha.md`.

### 5.3 Juice Discipline

- Scale feedback to significance. If everything shakes, nothing does.
- Juice never hides information. Particles covering what the player needs to see are a bug.
- Every juice layer can be reduced (§6): a shake slider, a particle toggle, reduced-motion parity.
- House motion style: hover is silent and subtle; press is fast (~80 ms) and decisive; entrances ease out and exits ease in. Use one easing family everywhere.

### 5.4 Failure Communication

Failure answers three questions instantly: **what** happened, **why**, and **what to do differently**, in the fiction's voice and without blame. A lapse is a normal state of the world (an unlit card, a quiet field), never alarm colours or guilt copy.

## 6. Accessibility (not optional, not a settings sub-list)

This section is a summary of thresholds; `references/accessibility.md` is authoritative and fuller, and wins on any disagreement. Five threshold rules:

- **Colour never carries meaning alone.** Pair every colour signal with a shape, icon, label, or position cue.
- **Text scales** without breaking layout or clipping inside shaped frames, and body text is tested at the platform's real viewing distance (couch, desk, arm's length).
- **Focus order is designed.** Controller and keyboard navigation follows the visual layout, and focus is always visible. On controller and keyboard platforms no screen requires a pointer; touch-first and mouse-first games offer an alternative to every gesture or precision action.
- **Reduced motion** swaps flips and wipes for short crossfades and disables shake and particles, with identical information and input timing.
- **Photosensitivity (WCAG 2.3.1, a hard limit, not a guideline):** no more than three flashes in any one-second period — no full-screen flashing above that rate, reward ceremonies included, and no saturated red flashes.

Where any other rule conflicts with this section, this section wins.

## 7. Onboarding

**The cardinal rule:** the best tutorial is no tutorial. If the game needs extensive instruction, fix the design first; tutorials are for what remains.

Descend this ladder only when the higher rung fails:

1. **Implicit**: the environment teaches (the first room has one door; the hub has one glowing action).
2. **Contextual prompts**: shown at the moment of relevance, for the active input device, without interrupting play, and retired once the player has done the action successfully a few times.
3. **Guided scenario**: a controlled, can't-fail first encounter.
4. **Explicit instruction**: text or voice, skippable, as a last resort.

**Pacing:** one verb in the first 30 seconds; the primary loop once, end to end, in the first 5 minutes; systems one at a time in the first hour; combinations and depth after that. Never front-load, because the player's attention is the scarcest resource in the design. Economy-shaped onboarding (such as guaranteeing a strong first pull) is a game-design decision: propose it, don't assume it.

## 8. Input

Design for the primary platform first; adapt, don't port.

- **Controller:** full directional navigation everywhere (never a mouse-only menu), radial menus for dense selection, large targets.
- **Keyboard and mouse:** hotkeys for frequent verbs, cursor-native grids, full keyboard navigation as a baseline.
- **Touch:** targets at least 44 pt (iOS) / 48 dp (Android), primary actions in the thumb zone, a visible alternative for every gesture.
- **XR:** see `references/genre-calibration.md`.

Detect the active input device and swap prompts instantly; never show keyboard prompts to a controller player. Keep sensitivity and settings separate per input method.

## 9. Anti-Patterns

Most of these restate earlier rules and are indexed here:

- **The App Relapse**: failing §1.2 on any shipped screen.
- **The Dashboard Hub**: equal-weight tiles instead of a centre of action (§2.1).
- **Moved Furniture**: updates that relocate familiar controls or currencies. Add; don't move (§2.1).
- **HUD Maximalism**: strategic information in persistent space (§4).
- **Hidden Math**: odds, costs, or guarantees behind links or in fine print (`references/economy-shop-gacha.md`).
- **Unskippable Ceremony**: spectacle on repeat actions with no instant mode (§1.4).
- **The Unskippable Tutorial**: forced instruction for returning or genre-literate players (§7).
- **Red-Dot Creep**: badges on every destination. Budget them, each tied to something the player already values: one for the whole game is a strong default for focused single-player games; live-service games budget per surface with a hard total (see `references/genre-calibration.md`).
- **Menu Labyrinths**: anything past 3 levels (§2.2).
- **Guilt UI**: streaks framed as threats, lapses as failures, countdowns on the hub. (Stance: retention built on anxiety is a loan, not an asset.)
- **Inconsistent Iconography**: one icon, one meaning, everywhere. A sword that means "attack" on one screen and "equip" on another breaks the mental model.
- **Style Without System**: screens that are individually pretty but share no tokens (§3).
- **Example Cloning**: shipping a reference palette instead of deriving one from the fiction (§3).
- **Over-Correction**: stripping data a strategy or sim player needs just to pass §1.2.

## 10. Review Checklist

Run this against each screen. Report only failures and N/As, each with a reason. A checklist that forces nonsense answers gets ignored, and an ignored checklist is worse than none.

| # | Check | Applies to |
| --- | --- | --- |
| 1 | The screen's role in the fiction fits in five words (§1.1) | All except settings/legal |
| 2 | App-Smell score ≤ 1 (§1.2) | All, subject to §1.2 calibration — software-fiction and data-density exemptions apply; cozy/software genres score chrome only |
| 3 | The screen has a nameable centre of action (two-second test, §2.1) and at most one primary-*styled* action; destinations styled subordinate (§2.1) | All |
| 4 | Every colour does its one assigned job (§3) | All |
| 5 | A returning player finds everything where they left it (§2.1) | Hub, persistent screens |
| 6 | Milestone rewards are ceremonial; working surfaces and routine rewards are fast (§1.4) | All |
| 7 | Odds, costs, and guarantees are on the surface (`references/economy-shop-gacha.md`) | Shops, banners, priced actions |
| 8 | Badges are within the game-wide budget and carry real information (§9) | Hub, navigation |
| 9 | Readable and navigable with sound off, motion reduced, text scaled, and colour removed; no flashing past the threshold (§6) | All |
| 10 | Empty and locked states show the *place* and a path forward (§2.3) | Lists, collections, hub |
| 11 | Failure and error states say what, why, and what next, without guilt (§5.4) | Any screen that can fail |
