# Deebadoo Visual Identity — "Deebadoo" Design System

**Status:** Design direction v1, 2026-12-09. Companion to the Gacha Feature Playbook.
**Evidence base:** the gacha visual-aesthetics research (Genshin, Honkai: Star Rail, Wuthering Waves, Zenless Zone Zero, Master Duel, Arknights, Blue Archive, Reverse: 1999, Limbus Company, Persona 5). Where the research could not verify a fact (official motion timings, Master Duel's exact hexes), this document says so and labels its own values as *our* specs, not theirs.

---

## 1. The identity in one page

**The fiction.** Every top gacha commits to an interface fiction — HSR's phone, Arknights' workplace terminal, Genshin's spellbook. Deebadoo's is:

> **You are a duelist. Your day is a duel field. The app is your duel terminal — the machine that records the duel, deals the cards, and keeps the archive.**

Everything visual follows from that sentence. Habits are cards laid on the field. Completing one is a summon. The collection is the archive vault. The home screen is the field at rest, not a dashboard. This is what makes Master Duel's angular frames *diegetic* rather than decorative — the same trick HSR and Arknights use — while the identity stays Deebadoo's own: warmer, more personal, and quieter than Konami's tournament-arena chrome.

**Three pillars.**

1. **Arena, not app.** Deep field navy, chamfered metal-glass frames, electric-blue edge light. Screens feel like standing in a dark arena looking at a lit field — calm at the edges, bright at the centre of action.
2. **Gold is earned.** Gold appears only where the user has *done* something: primary actions, top rarity, streaks, rewards. Blue is the colour of the system; gold is the colour of the player. (Arknights' one-job-per-colour rule, applied to value instead of function.)
3. **Ceremony for rewards, silence for everything else.** Browsing is fast, flat, and quiet. Pulls, level-ups, and day-completion get the full spectacle. The contrast is what makes the spectacle feel like a reward — Genshin's calm-cream browsing vs starfield wish screen, in our palette.

**Signature motif: the Shard.** A rotated square (diamond) — ◆ — is the system's mark. It appears as: the panel header marker, the bullet in lists, the shape of heatmap cells, the particles in every burst, the notch in the logo lockup, and the cursor of every progress gauge. One shape, everywhere, until it reads as "Deebadoo" the way the star reads as Genshin. The secondary motif is the **summon ring**: a thin double circle, used at 4–6% opacity as a watermark on empty states and the field background, and at full brightness only during the pack ceremony.

**What this identity is not.** Not a Master Duel skin: Not neon cyberpunk (the pre-Dec 2 theme): the current build's navy/gold direction is the seed, this document is its grown-up form. Not playful-mobile (Duolingo-style): no mascots waving, no rounded bubbly UI — the tone is a tournament official, not a cheerleader. Encouragement comes from ceremony and numbers, never from characters nagging.

---

## 2. Colour

Dark-first. Light mode is explicitly deferred (Blue Archive proves light can work; it is not this brand).

| Token | Hex | One job |
| --- | --- | --- |
| `--field` | `#070B1A` | Page ground. Layered: radial blue glow top-right, gold glow bottom-left at ≤10%, faint diagonal circuit lines, summon-ring watermark on hub screens only |
| `--panel` | `#0E1730` (or `#0E1730CC` + 8px backdrop blur) | Cards and panels — glass-metal, never flat print (that is ZZZ's fiction, not ours) |
| `--panel-raised` | `#131E42` | Modals, popovers, the reveal stage |
| `--edge` | gradient `#2E6BFF → #38BDF8` | Panel glow edges, selection, links, focus rings — *the system's colour* |
| `--gold` | `#F5C542`, gradient `#FFE27A → #D99A16` | **Primary actions, UR/SE rarity, streaks, rewards — nothing else** |
| `--text` | `#EDF2FF` | Body text |
| `--muted` | `#93A4C8` | Secondary text, micro-labels |
| `--success` | `#34D399` | Streak kept, completion confirmations |
| `--danger` | `#F43F5E` | Errors and the *single* permitted alert badge (streak at risk) |
| Currency: DP | cyan diamond `💠` treatment | Duel Points always set in cyan with the shard glyph — currency is system, not reward, so it is blue, not gold |

**Rarity ladder (reward cards only — never UI chrome):**

| Rarity | Treatment |
| --- | --- |
| Common | Slate `#9AA7BD` frame, matte, no shine |
| Rare | Blue `#4CC3FF` frame, silver name |
| Super Rare | Violet `#B26BFF → #FF6BD6` foil art window |
| Ultra Rare | Gold frame, gold name, slow holographic sweep |
| Secret Rare | Prismatic animated foil (rainbow position cycle), white-hot name |

**Attribute colours** (habit categories wear these as their attribute chip — the monster-card homage):

LIGHT/Health `#F7D774` · WATER/Learning `#4DB2FF` · FIRE/Exercise `#FF6A4D` · EARTH/Home & Money `#C98D4B` · WIND/Social `#4DFFB8` · DARK/Focus & Work `#9A6BFF` · DIVINE/meta (streaks, seasons) `#FFE9A8`.

Rule: an attribute colour may tint its own cards and chips only. It never colours navigation, buttons, or text.

---

## 3. Shape language

- **Chamfer everything.** `clip-path` corner cuts of 10–14px on two opposite corners for panels, buttons, cards, modals, inputs. Border-radius is 0 across the system except: currency chips and avatars (pills/circles), the completion toggle (a circle — the one round interactive element, so it reads as a *seal*), and heatmap cells (diamonds).
- **Panels:** 1px gradient border (edge blue, 40% → 8%), inner top hairline in gold at 25% on hero panels only, header strip with a tracked-caps micro-label and a ◆ shard marker at left.
- **Tabs:** slanted parallelogram strip (Persona/Master Duel energy at low intensity). Active tab: gold text + gold underline glow. Inactive: muted, no fill. Never filled pills.
- **Buttons:**
    - *Primary* — gold gradient fill, near-black (`#231A02`) bold caps text, chamfered, glow `0 0 18px gold/35%`. One primary per screen, maximum.
    - *Secondary* — dark translucent fill, blue edge, white text.
    - *Ghost* — text with a ◆ bullet, no box.
    - *Disabled* — desaturated, **glow removed**. Glow means actionable; a glowing disabled button is a lie.
- **The completion toggle** stays a seal: blue ring at rest, igniting to a gold radial fill with the check on completion. It is the most-touched element in the app and gets the most satisfying animation budget after the pack ceremony.

---

## 4. Typography

Two families maximum (Genshin's unity rule), plus tabular numerals.

| Role | Spec |
| --- | --- |
| Display / wordmark / big numbers | **Cinzel** 700–900 for the wordmark and ceremonial numerals (level, DP jackpots); **Rajdhani** 600–700 for headings, button labels, tab labels |
| Body / UI | **Inter** (fallback system-ui), 15–16px minimum, weight 500–600 |
| Micro-labels | Rajdhani 700, 11–12px, uppercase, letter-spacing 0.12em, `--muted` (Arknights tracking) |
| Stats & currency | `font-variant-numeric: tabular-nums`, always — numbers must never jitter as they count |
| Hierarchy | micro-label → value (20–32px) → body (15px). Nothing below 12px anywhere |

Readability is a brand rule, learned from ZZZ's "hard on the eyes" criticism and Persona 5's toned-down first menus: condensed type is for labels and numbers, never for sentences; contrast ≥ 4.5:1 for body text; the spectacle never compromises the reading.

**Voice in UI copy** (visual identity includes words): short, declarative, tournament-register. "SUMMON" not "Open a pack!" — "DAY COMPLETE" not "Great job!!" Exclamation marks are rationed like gold: rewards screens only.

---

## 5. Screens

**Home — the Field.** Top bar: wordmark, level plaque (XP), DP chip. Centre: today's habit cards laid on a field mat with faint zone outlines — completed cards flipped face-up and lit, pending cards face-down style (dimmed, shard watermark). One ace slot: today's hardest or most-streaked habit gets the large splash position. Bottom: the day gauge (Activity-style bar with reward milestones on it) and a single gold CTA that appears when the day's target is met: **COMPLETE DAY →**. No pop-ups on entry (Master Duel's praised restraint vs Duel Links' bombardment). Nothing on this screen ever moves position between versions.

**Checklist — the Field, working view.** Same cards, denser list layout for speed; the seal toggle; date navigation as slim chevron blades. This screen is *browsing*, so it stays calm: no starfield, no ceremony, animations capped at the toggle pop and burst.

**Summons — the Vault stage.** The one ceremonial screen: starfield/summon-ring background permitted here and only here. Banner panel with rates, pity counters, and DP costs always visible *before* the pull button (the FTC lesson: the math is part of the design, on the surface). Pack buttons gold; ten-pack gets the larger blade with its guarantee stated on the button itself.

**Collection — the Archive.** Portrait card grid, filter chips (rarity, attribute, owned/missing) and sort present from day one (Genshin's missing-filter lesson). Unowned = silhouette with shard watermark. Rarity sections headed by tracked-caps micro-labels.

**Reveal — full-stage, no chrome.** Nothing on screen but the ceremony and Skip. Results are recorded before the animation starts; skipping loses nothing.

**Profile/Settings — the Dossier.** Arknights treatment: serial-style fields, tracked-caps labels, dense but quiet. This is where statistics, pull history, and data controls live.

---

## 6. Motion

Genre motion timings are not officially published anywhere the research could find; the values below are **our specs**, set from general game-UI guidance (feedback 100–200 ms, transitions 200–400 ms) and the documented patterns. One easing curve family everywhere: out-expo `cubic-bezier(0.16, 1, 0.3, 1)` for entrances, ease-in for exits, spring `cubic-bezier(0.34, 1.56, 0.64, 1)` reserved for the toggle pop and the level-up toast — bounciness is rationed to rewards, like gold.

| Moment | Spec |
| --- | --- |
| Hover | 120 ms ease-out, scale 1.03, edge glow +30% |
| Press | 80 ms, scale 0.97, glow collapses |
| Panel enter | 260 ms out-expo, translateY 12px + fade |
| Grid stagger | 35 ms per item, total capped at 500 ms |
| Tab change | 180 ms diagonal wipe at 8° (Persona's slash at \~20% intensity) |
| Habit complete | Seal ignites, card flash, 8 shard particles in the habit's attribute colour, streak number counts up over 400 ms |
| Level up | Gold toast springs from bottom, wordmark-grade numerals |
| Pack ceremony | 3 stages: (1) pack rises, edge glow *telegraphs the best rarity* before any card is seen (blue → violet → gold — the genre's colour-before-identity grammar); (2) burst, cards land face-down on a reflective field; (3) flips left → right, SR gets a sparkle sweep, UR/SE slow to 600 ms with gold wash. **Always skippable; an instant-open mode in Settings** |
| Foil | SR+ cards: holographic sweep tied to pointer position; the prismatic "Royal" treatment is reserved for Secret Rares and perfect-week rewards only |
| Idle | Ace card breathes (scale 1.000 ↔ 1.015, 4 s), particles drift on the Field, background parallax ≤ 8px on pointer move. Nothing idles on working screens |
| Reduced motion | `prefers-reduced-motion` or the in-app setting: flips/wipes become 120 ms crossfades, particles and parallax off, counts snap. Same information, same timing of *input* |

**Sound (small, synced, mutable, off until first interaction).** Press = short metallic tick. Complete = low thump + chime. SR = rising arpeggio. UR/SE = fanfare sting. Hover = nothing. The existing optional background music stays on its own toggle, separate from effects.

---

## 7. Rules (anti-patterns adopted as law)

1. **Max one alert badge in the e ntire app** (streak at risk). No red-dot sweeping — the genre's most documented complaint.
2. **Max two currencies on any screen** (DP + XP/levels). Shards live in the Collection/Crafting context only.
3. **Gold rationing:** if a screen has more than one gold element that isn't a reward or the primary action, it's wrong.
4. **Never rearrange Home.** Add screens; don't move things. Muscle memory is a feature (Genshin's menu-reshuffle lesson).
5. **Filters and sort ship with the feature**, not in a later patch.
6. **Rates, pity, and costs are always on the banner**, never behind a Details tap.
7. **The ceremony is always skippable**, and results are never hostage to an animation.
8. **Seasonal reskins change the field, not the furniture:** a winter Field gets snowfall particles and a frost edge tint; layout, positions, and colours of meaning do not change.

## 8. Borrow map (what came from where)

Master Duel → chamfered frames, pack ceremony structure, foil tiers · HSR → diegetic terminal fiction, gold hairline rationing, "ready" colour discipline · Arknights → one-job-per-colour, tracked-caps micro-labels, dossier-style stats · Genshin → ceremonial vs browsing background split, rarity expressed as frame richness · ZZZ → big confident numerals (kept legible), sticker energy *only* on event banners · Persona 5 → diagonal wipe transitions, toned down · Blue Archive → notification restraint, friendly currency chips · Reverse: 1999 → seasonal/event screens as collectible "postcards" — a distinct framed treatment per event, so events feel like objects in the archive.

## 9. Implementation notes (current web build)

- Tokens above map 1:1 to CSS custom properties; the current build's `--gold #E8B64C` should shift to `#F5C542` and `--panel` to `#0E1730` to match this spec.
- Chamfers via the existing `--clip` / `--clip-sm` clip-paths; keep the 14px/9px cuts.
- Fonts already load Cinzel + Rajdhani; add Inter for body (current build falls back to system sans, acceptable but Inter unifies cross-platform).
- Foil sweep on habit cards and the shard burst already exist; retune burst colour to the habit's attribute colour per §6.
- The reveal's rarity telegraph (stage 1 glow) is the one ceremony element not yet in the reference build — it is also the highest-value addition: it is the beat every top game uses to make a pull feel like an event.