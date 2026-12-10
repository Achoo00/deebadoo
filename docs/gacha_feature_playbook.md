# Gacha Feature Playbook — for a habit-support RPG card collector

**Purpose.** A design reference for collection, progression, and reward loops in a habit app. These are options, not a checklist: use mechanics that support the user's own habits, make odds and costs clear, and let a missed day be a normal lapse. Status reflects the current checkout (✅ built · 🔶 partial · ⬜ not built).

**The one-sentence theory.** A collection loop can make real-life habit progress feel visible: a **daily loop** (a useful check-in), a **collection loop** (a set with a clear denominator), and a **progression loop** (earned growth). Scarcity is optional and should not make the habit app feel urgent or punishing.

---

## CORE FEATURES

### 1. Earnable in-game currency ✅
- **What:** A free currency that turns recorded habit progress into collection options.
- **Here:** Duel Points (DP), separate from XP: each newly recorded habit/date completion awards 25 DP once. Removing that completion claws back the original 25 DP; re-adding it does not pay again. The balance is visible in the header.
- **Current costs:** One five-card pack costs 100 DP; a ten-pack bundle costs 900 DP (10% below ten singles). Daily login and Battle Pass rewards also add DP; see the economy review before changing values.

### 2. The pull itself — a ceremony, not a button ✅
- **What:** A clear, skippable reveal that gives each saved pull a moment without delaying the user.
- **Here:** Full-screen sealed-pack and card-by-card reveal, rarity-scaled visuals, and Skip. Results are recorded before the animation starts, so skipping does not lose pulls.

### 3. Tiered rarity with disclosed rates ✅
- **Here:** The app-defined per-card weights are Common 60% · Rare 25% · Super Rare 10% · Ultra Rare 4% · Secret Rare 1%. Rates are printed on the banner and paired with rarity-scaled frames and foils. These are not official booster odds.

### 4. Pity systems ✅
- **Here:** Each banner guarantees a Secret Rare within 10 packs, with its counter shown before a pull. A ten-pack bundle separately guarantees at least one SR+. There is no single-pack SR+ floor and no UR guarantee by pull 80.

### 5. A finite, visible collection to complete ✅
- **Here:** Loading the validated LOB catalog activates a 30-printing collection track with missing-card silhouettes, rarity totals, and completion percentage. Demo cards do not count toward this track.

### 6. Duplicates are never worthless ✅
- **Here:** A player can dismantle any extra copy while keeping one copy of that printing. Each extra copy yields one shard of its rarity; it does not convert automatically to DP.

### 7. Daily login rewards with an escalating streak ✅
- **Here:** Manually claim for today in Home or Summons. Rewards are 100, 150, 200, 250, then 300 DP daily from day 5 onward. A missed day resets the current streak; the best streak is retained for the seven-day achievement. Claims cannot be backdated.

### 8. Rotating missions (daily + weekly) ⬜
- **Status:** No separate rotating mission system is implemented. The checklist and home dashboard show habit progress, but there are no daily/weekly mission goals or mission claims.

### 9. A collection progression summary 🔶
- **Here:** Overall and category XP levels exist. Duel Power or another collection-derived stat is not implemented.

### 10. The 10-pull bundle with a guarantee ✅
- **Here:** Ten five-card packs cost 900 DP instead of 1,000 DP à la carte and guarantee at least one SR+ card. This is a 10% discount.

---

## NICE TO HAVE

### 11. Rotating limited banners ⬜
Time-boxed featured pools are not implemented. If considered later, define dates, reruns, collection ownership after expiry, and a no-pressure presentation first. The existing per-banner pity field is not a complete banner lifecycle system.

### 12. Featured guarantee and spark ⬜
Neither a featured-card 50/50 nor a spark is implemented. These require additional per-banner state and clear transfer/expiry rules.

### 13. Battle pass / season track ✅
The free monthly track has 30 tiers at 50 XP each. New current-month habit/date completions award 10 pass XP once. DP rewards total 1,300 when all DP tiers are claimed; tier 30 grants the season card. Claims are manual.

### 14. Something to do with the cards — full duels ⬜
No duel engine, battles, or PvE ladder is implemented. The intended direction is a full Yu-Gi-Oh! simulator; a simplified ATK-only auto-battle would not meet that goal.

### 15. Deck building ⬜
Choosing *which* 10–20 cards form your deck (synergies by attribute/type) adds mastery and identity on top of luck. Deck slots, saved decks, and a "recommended" auto-fill keep it approachable.

### 16. Crafting — a deterministic duplicate sink ✅
Each dismantled extra copy grants one shard of its rarity. Crafting a chosen card from the loaded catalog costs 5 Common, 10 Rare, 20 Super Rare, 40 Ultra Rare, or 80 Secret Rare shards. At least one copy of a printing must remain.

### 17. Achievements & collection milestones ✅
Claimable one-time rewards: 10/25/100 habit check-ins (50/100/250 DP), seven-day best login streak (150 DP), 10/30 distinct printings (100/300 DP), and first known SR+ (100 DP). The achievement panel is in Summons; no home-screen next-milestone teaser is implemented.

### 18. Events ⬜
Weekend double-gem events, a "boss raid" week where total completions across all habits damage a boss with huge ATK for a shared reward, seasonal pools (winter cards in December). Events refresh the daily loop without new systems, and double-reward weekends measurably spike engagement in every live-service game.

### 19. Comeback rewards ⬜
If a user disappears for 7+ days, greet them with a "Welcome back" bundle (free 10-pull or a gem pile). It sounds backwards — rewarding absence — but it converts a lapse into a re-hook instead of a guilt spiral, and guilt spirals are how habit apps die.

### 20. Near-goal progress summaries 🔶
The banner shows Secret Rare pity, the Battle Pass shows next-tier progress, and the finite collection shows completion. A wallet-to-next-pack summary is not shown on Home or Checklist; avoid turning every screen into a prompt.

### 21. Cosmetics & identity ⬜
Card sleeves, playmat backgrounds, avatar frames, profile titles ("Vault Breaker"). Zero power, pure expression — and in multiplayer or shared contexts they become status. Even solo, a chosen playmat makes the app feel *theirs*.

### 22. Social pressure (opt-in) ⬜
Friend leaderboards (Duel Power, streaks), guilds/clans with shared weekly goals, gifting a daily free pull to a friend. Social obligation is the stickiest retention force there is — and the most dangerous to bolt on late, so decide early if this app is solo or social. *(Note: the original spec deliberately chose no reminders and local-only data; social features and push notifications both reopen settled decisions D-26/D-30 and should be a conscious choice, not scope creep.)*

### 23. Push reminders ⬜ — handle with care
"Your login streak ends in 3 hours" is the genre's most effective — and most resented — mechanic. If ever added: opt-in only, max one per day, tied to something the user already values (a streak *they* built), never generic nagging.

### 24. Sound & haptics 🔶
The app has optional background music, but no summon-specific sound effects or haptics. Reduced motion is supported; audio feedback remains future polish.

### 25. Statistics & history 🔶
Paginated newest-first pull history is implemented. Lifetime pull totals, rarity breakdowns, and luck statistics are not.

---

## Economy guardrails (so rewards stay supportive)

- **Track all DP sources and sinks.** Sources are check-ins, login rewards, Battle Pass tiers, and achievements; sinks are packs. Shards are separate and come only from dismantled duplicates.
- **No paid currency or paid power.** Duel Points and cards remain earned in-app.
- **Keep costs, rates, and guarantees visible.** The banner already shows base weights and Secret Rare pity.
- **Let lapses be ordinary.** Avoid countdown pressure, loss framing, and reminders. The login streak is a reward, not a penalty for taking a day off.
- **Keep the habit primary.** The collection should support the user's real goals without requiring extra app time.

## Recommended next work

1. Decide whether the current DP budget is intentionally generous; use the local transaction ledger to review actual source/sink totals before changing values.
2. Run a technical feasibility spike for a full duel simulator, starting with OCGCore/EDOPro integration in the browser-only app.
3. Decide the simulator architecture and license fit before building battle UI. Defer limited banners, featured 50/50/spark, and push reminders while that decision is open.
4. Consider collection statistics and gentle progress summaries after the simulator direction is decided.

See the [current DP economy review](GACHA_ECONOMY_REVIEW.md) and [duel simulator feasibility review](DUEL_SIMULATOR_FEASIBILITY.md) for the current values and technical findings.

---

## MARKET NOTES (REFERENCE ONLY; FIGURES NOT VERIFIED)

The examples below can inspire questions about daily friction, pity visibility, and event cadence. The listed numbers and claims have not been independently checked here; do not treat them as market-tested defaults or use them to set Deebadoo values without source-level verification.

### Daily rewards and session length

Possible comparison dimensions (exact figures are unverified):

| | Genshin | HSR | WuWa | ZZZ |
|---|---|---|---|---|
| Daily checklist payout | 60 Primogems | 60 Stellar Jade | 60 Astrite | 60 Polychrome |
| Pull cost | 160 | 160 | 160 | 160 |
| Daily session length | ~15–30 min | ~20 min (checklist 5–10) | ~20–25 min | ~10–15 min (errands 4–10) |
| Stamina | Resin 200, +1/8 min | Trailblaze Power 300, +1/6 min, overflow banked as Reserve | Waveplate 240, +1/6 min, overflow at half rate | Battery 240, +1/6 min, +60 from daily coffee |
| Reset | 04:00 server; weekly reset Monday 04:00 | same pattern | same pattern | same pattern |

Do not use the stated pull-income ratio as a target for Deebadoo. The app's local DP schedule is summarized in `GACHA_ECONOMY_REVIEW.md`.

### Pity, compared (base rate / soft pity / hard pity / featured rule)

| Game | Base | Soft pity | Hard pity | Featured guarantee |
|---|---|---|---|---|
| Genshin (character) | 0.6% | ~74 (community) | 90 | 50/50; "Capturing Radiance" (v5.0) softens losses; worst case 180 |
| HSR (character) | 0.6% | ~74 (community) | 90 | 50/50, worst case 180 |
| WuWa (character) | 0.8% | ~66 (community) | 80 | 50/50, worst case 160; **weapon banner has no 50/50 — featured guaranteed, worst case 80** |
| Arknights | 2% | **published:** +2%/pull after 50 dry pulls | 100% at pull 99 (avg ≈ 34.6) | 300-pull spark on limited banners |
| Blue Archive | 3% (6% on Fest) | — | 200-pull spark | spark = pick the featured |
| NIKKE | 4% SSR / 2% featured | none | none | 200 Gold Mileage buys featured — **never expires, carries across banners** |
| FGO | 1% | none | 330-roll guarantee (added 2022, after 7 years with none) | does **not** carry across banners — the cautionary tale |

Duplicates everywhere become 0–6 upgrade tiers (Constellations / Eidolons / Mindscape Cinema / Resonance Chains — 7 copies total), overflow converting to shop currency.

### Cadence

~42-day versions, two banner phases of ~3 weeks each, endgame modes on offset cycles (HSR's three endgames run 6-week cycles staggered by 2 weeks; WuWa's two run 28-day cycles offset by 2 weeks) — so a "reset moment" lands every few days, never all at once. Monthly revenue swings of ±25–55% track banner releases: the scarcity schedule *is* the business model. HSR passed $2B in mobile gross in under two years (AppMagic figures as reported in press; mobile only).

### The anti-fatigue trend — the strongest signal in the research

**Every major title has shortened its daily over time; none has lengthened it.**

- **HSR's Activity Point bar:** the day completes at 500 points, but ~1,700 points of activities are on offer — players finish "dailies" by doing whatever they wanted to do anyway. Five milestone chests on the bar, one-click claim-all.
- **Genshin Encounter Points (v4.1):** skip the daily commissions entirely and earn identical rewards from any play; the long-term variant auto-converts — spend 200 Resin and all four commissions claim at once.
- **ZZZ:** its TV/Array Mode was so disliked it was phased out of the story from v1.2 and its commissions reworked in v1.4 — a studio amputating a core mode because the daily *feel* was wrong.
- **WuWa (2024 dev letter):** public apology, compensation, a free 5-star voucher, redesigned Skip UI, Echo-grind fixes.
- **Arknights / Blue Archive:** Auto-Deploy and Sweep — replay a cleared task with one tap. The daily gets *faster* the longer you've played.

### UI patterns that carry the retention

1. **The home screen is a place, not a menu** — you log into a world/hub (Sixth Street, HSR's in-fiction phone menu) and a character greets you. Menus are diegetic wherever possible.
2. **The checklist is a filling gauge with reward chests on it**, not a list of chores.
3. **The pull is a full-screen ceremony** — banner art, countdown, rarity telegraphed by colour (gold meteor / warp train / TV static), skippable, with a Details + History page for odds.
4. **Red dots, countdowns, and character art** are the three UI retention cues named in academic analysis of these games — and red-dot/menu bloat is simultaneously the most persistent player complaint. Ration them.
5. **Persistent complaints to beat, not copy:** no in-game pity counter in Genshin/WuWa (players keep spreadsheets), gear-substat RNG grind, red-dot fatigue. The FTC's $20M Genshin settlement over obscured odds for minors is the standing lesson on hiding the math.

---
