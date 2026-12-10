# Deebadoo — Product & Functional Specification v2

**Status:** Updated for v2.3 rewards and crafting
**Date:** 2026-12-09 (v2.3: login rewards, monthly Battle Pass, achievements, rarity shard crafting)
**Supersedes:** Deebadoo Application Overview v1
**How to read this document:** Every requirement is normative unless labelled *Planned* or *Out of scope*. Where v1 was ambiguous, this document makes a decision — all such decisions are listed in Appendix A (Decision Log) so they can be reversed in one place. Remaining unknowns are listed in Appendix B (Open Questions) and nowhere else; if it isn't in Appendix B, it is decided.

---

## 1. Purpose and scope

Deebadoo is a local-first summon and collection RPG fueled by habit progress. The Summons experience is the primary destination: players spend free Duel Points on randomized five-card packs, build a collection, track banner odds and guarantees, earn daily and seasonal rewards, and use rarity shards to craft chosen cards. Daily, weekly, and monthly habits remain the way to earn Duel Points and XP; habit organization, completion history, analytics, and levels remain available.

The optional card catalog is a personal-use collection of existing Yu-Gi-Oh! card printings and artwork supplied by YGOPRODeck. Enabled sets are built from the local YGOPRODeck archive and their artwork is served as local app assets; the game does not represent official booster contents or claim to reproduce official odds. The interface uses original styling and genre conventions rather than copied layouts.

The application uses a cyberpunk visual theme: **dark interface only** (there is no light theme and no theme setting), neon accents, glass-like panels, responsive layouts.

### 1.1 Scope tiers

| Tier | Meaning |
|---|---|
| **Core** | Required for the release this spec describes. |
| **Planned** | Designed here, not required for this release. Must not be partially shipped. |
| **Out of scope** | Explicitly not part of this product version. |

| Feature area | Tier |
|---|---|
| Habit CRUD, completions (today + historical), bulk completion | Core |
| Frequencies (structured, with presets) | Core |
| Categories and tags | Core |
| Checklist, calendar heatmap, weekly view | Core |
| Analytics (metrics as defined in §8) | Core |
| XP, category levels, overall level (§7) | Core |
| Duel Points, collectible packs, and card collection (§17) | Core |
| Daily login, free Battle Pass, achievements, and rarity shard crafting (§17.5) | Core |
| JSON import/export with preview, including card-game state (§10) | Core |
| Settings, onboarding, help, keyboard shortcuts (§11) | Core |
| Notes (§12) | **Planned** — not in this release, not in navigation |
| Multi-device sync, accounts, social sharing, reminders/notifications of any kind | **Out of scope** |
| Advanced recurring schedules, habit dependency chains | **Out of scope** |

### 1.2 Product goals

- Make it easy to record habits for today or historical dates.
- Present completion progress in checklist, calendar, and analytics views.
- Reward consistency with category XP, levels, streaks, and consistency bonuses.
- Make the summon, rarity reveal, banner rates, guarantee progress, and collection easy to understand.
- Keep the gacha economy transparent and in-game only: habits award Duel Points; there are no real-money purchases.
- Support configurable categories, tags, difficulty, and estimated completion time.
- Keep user data portable through JSON import and export.
- Operate entirely in the browser with local persistence and no account.

**Non-goal / risk disclosure:** because all data is local, clearing browser data destroys it, and data is stored separately in each device/browser — it does not sync between devices (§14.3). The app must state both facts, in those terms, in onboarding and in Settings. There is **no timed or nagging backup prompt** — backup is the user's action via Export (§10.2), surfaced in onboarding, Settings, and the header, and never pushed on a schedule.

---

## 2. Definitions (normative)

- **Calendar date / date key:** a `YYYY-MM-DD` string in the user's **home timezone** (`Settings.homeTimezone`, §3.6) — *not* the device's current timezone. All "today", streak, week, and month logic is computed in the home timezone, never in UTC and never in a travelled-to timezone. Travelling does not shift the app's day (D-31).
- **Week:** Monday 00:00 through Sunday 23:59, home timezone. Fixed in this version; not a user setting.
- **Month:** calendar month, home timezone.
- **Completion:** the fact that one habit was done on one calendar date. **At most one completion per habit per date exists.** Toggling, re-adding, and bulk-adding an existing completion are idempotent no-ops (no duplicate, no extra XP).
- **Period:** a day, week, or month, according to a habit's frequency.
- **Period met:** a period in which the habit's completion count is greater than or equal to its frequency target.
- **Future completions:** not permitted. The UI must not offer dates after today; import must reject future-dated completions and list them in the preview as rejected items.

---

## 3. Data model

### 3.1 Identity rule (changed from v1)

Every entity has a stable, generated `id` (UUID). **Names are display strings, never identifiers.** Renaming a habit, category, or tag changes only its name — history, XP, and mappings are unaffected. This replaces v1's name-keyed model; §10.5 defines migration of legacy name-keyed data.

### 3.2 Habit

```typescript
interface Habit {
  id: string
  name: string            // trimmed, 1–80 chars, unique case-insensitively
  categoryIds: string[]   // 0..n categories
  primaryCategoryId: string | null  // must be one of categoryIds, or null
  tagIds: string[]
  difficulty: number      // integer 1–5, default 1 (§4.3)
  estimatedTimeMinutes?: number  // integer 1–1440; display-only, affects nothing else
  frequency: HabitFrequency
  scheduledDays?: DayOfWeek[]  // optional set days, §3.3; absent = flexible, any day
  createdAt: string       // ISO timestamp; set once, never edited
  archived: boolean       // default false; see §4.4
  inactiveRanges: { from: string, to: string | null }[]  // archive intervals (date keys), §4.4/§6.2; `to: null` = currently archived
}
```

### 3.3 Frequency

The **structured frequency is the single source of truth.** Preset labels are UI shortcuts that write a structured value; they are never stored separately.

```typescript
type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'

interface HabitFrequency {
  period: 'day' | 'week' | 'month'
  target: number          // per-period caps below; there are no quantity habits (D-27)
}
```

**Per-period target caps (validation, §4.1):** `day` → target is exactly **1** (one completion per date, §2 — a daily habit is done or not done that day; recording missed past days is backfill, §4.5, not quantity). `week` → 1–7. `month` → 1–28 (28 is the largest target mettable in *every* month, including February). Anything outside is rejected at create/edit and at import.

| Preset label | Stored value |
|---|---|
| Daily | `{ period: 'day', target: 1 }` |
| Weekly | `{ period: 'week', target: 1 }` |
| 2x/Week | `{ period: 'week', target: 2 }` |
| 3x/Week | `{ period: 'week', target: 3 }` |
| 4x/Week | `{ period: 'week', target: 4 }` |
| Monthly | `{ period: 'month', target: 1 }` |
| Custom | any `{ period, target }` within the per-period caps above |

**Scheduled days (D-28).** A habit may optionally set `scheduledDays` — the specific weekdays it is planned for (e.g. a 3x/Week habit on Mon/Wed/Fri):

- If `scheduledDays` is absent, the habit is *flexible*: any day counts the same. This is the default.
- If present, it must be non-empty, and for a `week`-period habit the number of scheduled days must equal `target` (the scheduled days *are* the plan). For a `month`-period habit with scheduled days, the effective monthly target is derived — the count of scheduled weekdays falling in that month — and the stored `target` is ignored. For a `day`-period habit, scheduled days mean the habit is expected only on those days.
- A completion on a scheduled day is a normal completion. A completion on a **non-scheduled ("offset") day is allowed and recorded, counts toward the period's completion total (it can substitute for a missed scheduled day within the same period), but earns reduced XP (§7.3).**
- Expected completions and streaks are schedule-aware; the single definition lives in §6.2/§6.3.

### 3.4 Completions

```typescript
interface CompletionData {
  [date: string]: string[]   // date key → habit IDs, no duplicates per date
}
```

Example:

```json
{
  "2026-11-30": ["9f2c…", "b71a…"],
  "2026-11-29": ["9f2c…"]
}
```

### 3.5 Category and tag

```typescript
interface Category {
  id: string
  name: string        // trimmed, 1–40 chars, unique case-insensitively
  color: string       // hex color, validated
  icon: string        // name from the app's icon set
  description?: string  // ≤ 200 chars
}

interface Tag {
  id: string
  name: string        // trimmed, 1–40 chars, unique case-insensitively
  color: string       // hex color, validated
}
```

Default categories, created once on first run (and re-created by Reset): Health, Organization, Productivity, Intelligence, Creativity, Social. Defaults are ordinary categories afterwards — they can be edited and deleted under the same rules as user-created ones.

### 3.6 Settings

```typescript
interface Settings {
  // No theme field: the app is dark-only (§1).
  homeTimezone: string    // IANA timezone, e.g. 'America/Toronto'; set once on first run from the device, changeable in Settings (§11)
  onboardingCompleted: boolean          // default false
  reduceMotion: boolean                 // default false
  lastExportFilename?: string
}
```

This is the complete settings set for this version. Anything not listed here is not a setting.

### 3.7 Derived data rule

Statistics (§8) and XP (§7) are **always derived from `Habit` + `CompletionData` by replay, never stored as authoritative values.** Caching a derived value is permitted only if it is invalidated by any change to habits, categories, or completions. There is exactly one implementation of each calculation, in `lib/`; UI layers must not re-implement XP, streak, or analytics math.

---

## 4. Habit requirements

### 4.1 Create

- Required: name, frequency (defaults to Daily), difficulty (defaults to 1).
- Optional: categories, primary category, tags, estimated time.
- Validation errors are shown inline and block saving: empty/over-length name, duplicate name (case-insensitive), difficulty outside 1–5, target outside the per-period caps (§3.3), a scheduled-days/target mismatch (§3.3), estimated time outside 1–1440 minutes.
- `createdAt` is set at creation. Analytics denominators (§8) start at `createdAt`'s date.

### 4.2 Rename and edit

- Rename changes the name only (§3.1). Duplicate-name validation applies.
- Editing difficulty, frequency, categories, primary category, tags, or estimated time takes effect immediately and **applies to the full history on the next derived-data recompute** — including XP (§7.6). The edit dialog must say so in one line: "Changes apply to past XP and stats too."

### 4.3 Difficulty

Difficulty is an integer from 1 to 5. It is the only per-habit XP multiplier input (§7). No other value is valid; import must clamp-reject (reject the habit, list it in preview) rather than silently accept out-of-range difficulty.

### 4.4 Delete and archive

- **Archive** hides a habit from the checklist and from "outstanding" lists. Its history, stats, and XP remain. Archiving is reversible. This is the recommended path and the first option shown. Archiving appends an open interval to `inactiveRanges` (§3.2) and unarchiving closes it: **periods (or parts of periods) inside an inactive range do not accrue expected completions and do not break streaks (§6.2/§6.3)** — time archived is time the habit was not expected (D-29).
- **Delete** is permanent and requires a confirmation dialog stating the exact cost: number of completions that will be removed and the XP that will be lost on recompute. On confirm, the habit, its mapping data, and all its completions are removed, and derived data is recomputed.
- There is no third behaviour. A deleted habit's XP does not persist anywhere.

### 4.5 Completions

- A completion can be added or removed for today or any past date, per habit. **Backfill is unlimited by design (D-32):** there is no edit window — recording completions for days missed (e.g. while away from the app) is a normal, expected use. This is a personal, honour-system app with no leaderboard; no anti-backfill checks are built.
- Bulk completion adds a completion for every selected (or all visible) habit for one selected date; it is idempotent (§2).
- Removing a completion triggers a full derived-data recompute (§7.6).
- The checklist filter "show only incomplete" means: habits whose current period (per their frequency, for the selected date's period) is not yet met.

---

## 5. Categories and tags

- Full CRUD for categories and tags, with the validation in §3.5.
- **Deleting a category:** it is removed from every habit's `categoryIds`. If it was a habit's primary category, that habit's `primaryCategoryId` becomes `null` (see §7.5 for the XP consequence). The confirmation dialog states how many habits are affected.
- **Deleting a tag:** it is removed from every habit's `tagIds`. Confirmation states how many habits are affected.
- Category/tag edits must persist across reload in every path — this is an explicit acceptance criterion (§13), closing the v1 known gap.

---

## 6. Frequencies, progress, and streaks

### 6.1 Progress within a period

For the selected date, each habit shows `completions in that date's period / frequency target`, capped in display at the target (e.g. "2 / 3 this week"). "Outstanding" means the selected date's period is not yet met **and** the period has not ended.

### 6.2 Expected vs actual

There is exactly one expected-completions function, used by §6.1 displays, §7.2 consistency, and §8 rates. For a habit and a date range, expected completions are counted as follows:

- **Base rule (flexible habits):** `frequency target × number of periods overlapping the range`.
- **Scheduled habits (§3.3):** for `week` period, the base rule already matches the plan (scheduled days = target). For `month` period, count the scheduled weekdays falling in the range instead of using `target`. For `day` period, count the scheduled days falling in the range (each contributes 1).
- **First-period rule (D-29):** the period containing the habit's `createdAt` date is **skipped** (contributes 0 expected) unless the habit was created on that period's first day. A habit is never judged on a partial first period.
- **Inactive rule (D-29):** any day inside an `inactiveRanges` interval (§4.4) contributes 0 expected. For target-based counting, a period partially covered by inactivity is prorated by its active days: `expected for that period = target × active days in period / total days in period`, rounded to the nearest 0.5 for display and used unrounded in rate denominators.
- The current (incomplete) period is included and labelled as in-progress wherever expected-vs-actual is shown, including the heatmap summary and weekly view — except in completion *rates* (§8), which exclude the current period from both sides.

### 6.3 Streaks (defined for every frequency)

- A **period streak** is the count of consecutive periods met, walking backwards from the most recent *completed* period.
- The current, in-progress period never breaks a streak: if it is already met it counts; if it is not yet met it is skipped (grace), and the streak is counted from the previous period.
- Periods inside an inactive range (§4.4) are skipped in the streak walk — they neither count nor break a streak. The skipped first period (§6.2) likewise neither counts nor breaks.
- For a `day`-period habit with scheduled days, non-scheduled days are skipped in the streak walk (not expected, cannot break the streak); the streak counts consecutive *scheduled* days met.
- Daily habits: the period is a day, so this is the usual consecutive-days streak, with today as the grace period.
- `currentStreak` = period streak as of today. `longestStreak` = the maximum period streak over the habit's entire history.
- Streaks are expressed in the habit's own period unit ("4 weeks", not converted to days).

---

## 7. XP and levels

### 7.1 Constants

| Constant | Value |
|---|---|
| Base XP | 10 |
| Streak bonus | +10% per unit of current period streak, capped at +200% |
| Consistency bonus | +150% × consistency score (score is 0–1), capped at +150% |
| Comeback scaling | +10% of base difficulty per day since previous completion, gap capped at 20 days |
| Offset-day factor | ×0.5 XP for a completion on a non-scheduled day (§3.3), applied after all other factors |
| Level XP base | 100 |
| Level XP growth | ×1.5 per level |

*Changes from v1 are deliberate and logged (Appendix A, D-6/D-7): v1's consistency coefficient ("50% per unit") could never reach its own 150% cap under any 0–1 score, and v1's gap scaling was uncapped, paying the largest XP for the longest absence — the opposite of the product goal. v2 caps the comeback effect at 20 days and renames it honestly: it is a comeback bonus, not a consistency reward.*

### 7.2 Inputs, defined

For a completion of habit *h* on date *d*, evaluated during chronological replay:

- **Previous completion date:** the most recent completion date of *h* strictly before *d*, or none.
- **Days since previous:** calendar days between the previous completion date and *d*. For a first-ever completion, this is **0** (no comeback bonus).
- **Current period streak:** the period streak (§6.3) as it stood *immediately before* this completion is applied, i.e. built from periods before *d*'s period, plus — for daily habits — consecutive completed days ending the day before *d*.
- **Consistency score (0–1):** over the 28 calendar days ending the day before *d*:
  `score = min(1, actual completions in window / expected completions in window)`, where expected uses §6.2 scaled to the window and never counts time before the habit's `createdAt`. If the window contains no expected completions (brand-new habit), the score is **0**.

### 7.3 Formula

```text
scaledDifficulty = difficulty × (1 + min(daysSincePrevious, 20) / 10)
streakBonus      = min(0.10 × currentPeriodStreak, 2.0)
consistencyBonus = min(1.5 × consistencyScore, 1.5)

xp = round( 10 × scaledDifficulty × (1 + streakBonus + consistencyBonus) × offsetFactor )

offsetFactor = 0.5 if the habit has scheduledDays and d's weekday is not one of them; otherwise 1
```

The weekday of a completion is the weekday of its date key itself (a calendar fact, identical in every timezone). Offset completions still count fully toward period totals and streaks (§3.3, §6.3) — only their XP is halved.

Maximum possible multiplier from bonuses is ×4.5, and scaled difficulty is at most ×3 the base difficulty, so a single completion is bounded at `round(10 × (difficulty × 3) × 4.5)` = 675 XP at difficulty 5.

### 7.4 Worked examples (acceptance tests)

1. **First-ever completion, difficulty 2:** daysSince = 0, streak = 0, consistency = 0 → `round(10 × 2 × 1)` = **20 XP**.
2. **Daily habit, difficulty 2, completed yesterday, 5-day streak before today, consistency 0.8:** scaledDifficulty = 2 × 1.1 = 2.2; streakBonus = 0.5; consistencyBonus = 1.2 → `round(10 × 2.2 × 2.7)` = **59 XP**.
3. **Comeback, difficulty 1, 45 days since previous, no streak, consistency 0:** gap capped at 20 → scaledDifficulty = 1 × 3 = 3 → `round(10 × 3 × 1)` = **30 XP**. (In v1, with no cap, this same event paid 55 XP — and a 200-day absence would have paid 210 XP for one difficulty-1 completion. The cap is the fix.)
4. **Offset day:** example 2 repeated, but the habit is scheduled Mon/Wed/Fri and this completion falls on a Saturday → `round(59.4 × 0.5)` = **30 XP**. The completion still counts toward that week's total (§3.3).

### 7.5 Attribution

- Each completion's XP is attributed to the habit's primary category **as configured at recompute time** (§7.6). A habit with `primaryCategoryId = null` contributes to overall XP only, under a display grouping labelled "Uncategorized" (a display label, not a stored category).
- Overall XP = sum of all completion XP across all habits.

### 7.6 Recompute rule

XP is derived (§3.7). Any change to completions, difficulty, or primary category triggers a full chronological replay per habit, in date order, and all totals, levels, and notifications are based on the replayed result. Editing history can therefore raise *or lower* XP and levels; level-downs are shown without a celebration notification. Level-up notifications fire only for the net result of a user action, once, for the highest new level reached per category.

### 7.7 Levels

The XP cost to advance from level *L* to *L+1* is **incremental**:

```text
cost(L → L+1) = round(100 × 1.5^(L − 1))
```

Cumulative XP required to *reach* a level:

| Level | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Cumulative XP | 0 | 100 | 250 | 475 | 813 |
| Cost of next level | 100 | 150 | 225 | 338 | 506 |

- Levels are tracked per category and for overall XP, using the same curve.
- For any XP pool: `level` = the highest level whose cumulative requirement is ≤ pool XP; `progressToNext = (poolXP − cumulative(level)) / cost(level → level+1)`.

---

## 8. Analytics (each metric defined)

All metrics are derived (§3.7) and computed over home-timezone dates (§2). Archived habits are included in totals and history, and excluded from "outstanding"/checklist views; a toggle in Analytics includes/excludes archived, default include.

| Metric | Definition |
|---|---|
| Total completions | Count of all (date, habit) completion pairs. |
| Completion rate (per habit) | Periods met ÷ elapsed periods, from the habit's `createdAt` date through today, with elapsed/expected counted per §6.2 (first partial period skipped, inactive ranges excluded, scheduled days applied); the current in-progress period is excluded from both sides. Expressed as a percentage; a habit with zero elapsed periods shows "—". |
| Completion rate (overall) | Mean of per-habit rates, weighted by elapsed periods. |
| Current / longest streak | Per §6.3, in the habit's period unit. Overall streak displays are per-habit only — there is no cross-habit streak. |
| Completions this month | Count in the current calendar month. |
| Days since last completion | Calendar days (home timezone) from the most recent completion date to today; "never" if none. |
| Category performance | Per category: total XP, level (§7.7), completions attributed via habits currently assigned to that category, and completion rate over habits currently assigned. |
| Habit performance | Per habit: the per-habit metrics above plus total XP earned. |
| Heatmap | One cell per date; intensity = number of completions that date, in 5 bands (0, 1, 2, 3, 4+). |
| Weekly summary | Per week (§2): completions, periods met / expected (§6.2), and the same for the previous 11 weeks in the trend view. Clicking a trend point to navigate to that week is **Planned**, not Core. |
| Radar chart | One axis per category. Value = `100 × category total XP ÷ max category total XP` across categories (0 for all if the max is 0). Raw XP is shown in the tooltip/label so the normalization is never hidden. |
| Insights | **Removed from Core.** v1 named "trend and insight views" without defining an insight. Insights return only when each insight is specified with a formula and a threshold, as a Planned addition. |

---

## 9. Views and navigation

Tab navigation, nine tabs:

| Tab | Responsibility |
|---|---|
| Home | Dashboard with daily progress, habit/XP overview, and quick links |
| Checklist | Daily completion, date navigation (today/past only), outstanding habits, per-habit period progress, last-completion info, bulk completion, heatmap calendar, weekly view and summaries |
| Analytics | The metrics of §8, trends, radar chart |
| XP | Per-habit XP, category XP and levels, overall XP and level, level-up notifications, a static "How XP works" explainer reproducing §7 verbatim in plain language |
| Summons | Duel Points balance, active banner, base rarity weights, pity progress, full-screen reveals, summon history, and card collection (§17) |
| Habits | Create, rename, edit, archive, delete habits (§4) |
| Categories | Manage categories and tags (§5) |
| Import / Export | Export (§10.2) and import with preview (§10.3). *Renamed from v1's "Upload"; the header Export button is a shortcut to this tab's export action — one implementation, two entry points.* |
| Settings | §11 |

With no recognized route hash, the application opens **Home** as its default destination. Summons remains available in navigation as the primary collection and pull experience.

**Header (normative):** the header displays overall XP, the overall level, and progress to the next overall level, plus the Export shortcut. Category levels are **hidden by default** in the header. Activating the overall XP/level element (click, tap, or Enter/Space when focused) opens a popover listing every category with its level, XP, and progress bar to the next level — including "Uncategorized" (§7.5) when it holds XP — sorted by XP descending, with a link through to the XP tab for full detail. The popover closes on outside click, Escape, or re-activating the element, and is fully keyboard- and screen-reader-operable (it is a disclosure, not a hover-only tooltip: hover alone must never be the only way to reveal it). On narrow (mobile) widths the same popover renders as a full-width sheet under the header.

---

## 10. Data portability: export and import

### 10.1 Export format

```typescript
interface ExportPayload {
  format: 'deebadoo-export'
  version: '2.0' | '3.0'      // schema version; see §10.5
  exportedAt: string           // ISO timestamp
  metadata: {
    totalHabits: number
    totalCompletions: number
    dateRange: { from: string | null, to: string | null }  // date keys
  }
  habits: Habit[]
  completions: CompletionData
  categories: Category[]
  tags: Tag[]
  settings?: Settings
  cardGame?: CardGameData      // present in v3.0; absent in v2.0
  legacy?: unknown             // only when re-exporting migrated v1 data, §10.5
}
```

Metadata counts are recomputed from the payload at export time, not copied from UI state.

### 10.2 Export behaviour

- One click from the header or the Import / Export tab downloads a `.json` file named `deebadoo-export-YYYY-MM-DD.json` (home-timezone date).
- Export includes archived habits and all history. There is no partial/date-range export in this version.

### 10.3 Import behaviour

1. User selects a `.json` file. **Limits:** file ≤ 10 MB; ≤ 500 habits; ≤ 100,000 completions. Files beyond a limit are rejected whole, with the reason shown.
2. The file is parsed and validated against the schema (§10.4). **Validation is all-or-nothing: a malformed file imports nothing.** There is no silent acceptance and no partial import of an invalid file.
3. A **preview** is shown before anything is written: counts of habits/categories/tags/completions to be added, updated, or skipped, plus net Duel Points balance, opened packs, card copies, and imported banner guarantee counters; every conflict (§10.4) listed individually; every rejected item (e.g. future-dated completion, out-of-range difficulty) listed with its reason.
4. The user chooses **Replace** or **Merge** and confirms. Import is never executed from the file-selection step alone.
5. Loading and error states are shown for the whole operation; on failure the existing data is untouched.

### 10.4 Replace and merge, precisely

- **Replace** replaces *all* application data — habits, completions, categories, tags, card wallet/collection, and settings if present in the payload. Existing data not represented in the file is gone. The confirmation dialog says exactly this and requires a distinct confirm action (not the same click as selecting the mode).
- **Merge** never deletes existing data. Rules, applied in this order:
  - *Categories / tags:* matched by `id`; if no ID match, matched by name (case-insensitive) and the existing ID is kept; otherwise created new.
  - *Habits:* matched by `id`; if no ID match, matched by name (case-insensitive) — this is a **conflict**, listed in the preview, and on confirm the imported configuration overwrites the existing habit's configuration while its existing completions are kept; otherwise created new.
  - *Completions:* union of existing and imported, deduplicated per (date, habit ID). A completion is never duplicated (§2) and never removed by merge.
  - *Settings:* merge does not touch existing settings.
- A **conflict** means exactly: a habit matched by name but not ID, a category/tag matched by name but not ID, or an imported primary category that does not exist after category merging (resolved by setting primary to `null` and listing it). Nothing else is called a conflict.

### 10.5 Versioning and legacy data

- Payloads with `version: '2.0'` or `'3.0'` import natively. A v2.0 payload has no card-game state; replace initializes it empty and merge leaves the current card-game state unchanged. Payloads in v1 formats (name-keyed completions, habit mappings keyed by name) are accepted through a one-way migration: each distinct habit name becomes a new habit with a generated ID; name-keyed completions and mappings are re-keyed to that ID; unmapped names become habits with default configuration. The preview must state that migration occurred and list every habit created this way.
- Stored local data carries its own schema version (§13.1) and is migrated by the same code path. Export versioning is not a substitute for storage versioning.
- Unknown future versions (`version` greater than the app supports) are rejected with a clear message, never best-effort parsed.

---

## 11. Settings, help, and onboarding

- **Settings tab** contains exactly: home timezone (an IANA timezone picker, pre-filled from the device on first run; changing it re-derives "today" and all period logic immediately and the UI warns that streaks/displays may shift), reduce motion, the local-data risk disclosure (§1.2), Export, Import shortcut, and Reset (§13.3). There is no theme setting — the app is dark-only (§1).
- **Reminders: none (D-30).** The app sends no notifications of any kind — no push, no PWA notifications, no email. The only in-app signals are level-up notifications (§7.6) shown while the app is open.
- **Onboarding:** a first-run tutorial covering create → complete → XP → backup. It can be skipped, is shown once, and can be replayed from Settings. `onboardingCompleted` records completion/skip.
- **Help:** tooltips on XP terms in the XP tab, the "How XP works" explainer (§9), and a shortcuts dialog.
- **Keyboard shortcuts** (complete list for this version): `t` go to today; `←` / `→` previous/next day in Checklist; `n` new habit; `?` open shortcuts dialog. Shortcuts are inactive while typing in an input.

---

## 12. Notes — Planned, not in this release

Notes are **not** part of this release: no Notes tab, no heatmap note indicators, no note UI. The design, recorded so it is built once and built correctly later:

```typescript
interface HabitNote {
  id: string
  habitId: string        // the link v1's type was missing
  date: string           // date key the note is attached to
  text: string           // 1–500 chars
  createdAt: string      // ISO timestamp
}
```

(v1's start/end date range is dropped: a note is attached to one habit on one date. If range notes are ever wanted, that is a new decision, not a silent extension.)

---

## 13. Persistence and state

### 13.1 Storage

- Data is stored in `localStorage` through a storage adapter; all keys are prefixed `habit-tracker:`.
- The stored payload uses schema version 3. Existing v2 data is migrated without changing habits, completions, categories, tags, or settings; the new wallet and collection start empty. A stored version newer than the app understands triggers a read-only error screen ("data was written by a newer version — export/backup before continuing") rather than a destructive reset offer.
- Repository layer responsibilities: load, save, completion add/remove, bulk completion, reset, last-export-filename tracking. UI code never touches `localStorage` directly.

### 13.2 Failure behaviour

- **Quota exceeded on save:** the in-memory state is kept, a persistent banner warns that changes cannot be saved and urges export; the app never silently drops the write.
- **Corrupted stored data:** the raw value is copied to a `habit-tracker:v3:corrupt-backup` key, and the user is offered Import (restore from file) or Reset — never an automatic wipe.
- **Multiple tabs:** last-write-wins. On a `storage` event from another tab, the app reloads stored state and shows a transient notice. This limitation is accepted and documented; no locking is implemented.

### 13.3 Reset

Reset requires confirmation, then removes **all** `habit-tracker:*` keys — data, settings, and onboarding state — and re-seeds the default categories (§3.5). Nothing outside the prefix is touched.

### 13.4 State management

A single Zustand store over the repository is the state path for this version (§14). React Query / TanStack Query is **not** used: it manages server state, there is no server, and it must not become a second copy of habit/completion state. (v1 claimed both; v2 chooses one.)

---

## 14. Technology stack (recommended, v2.1)

Deebadoo has no backend, no accounts, no SEO surface, no server rendering need, and one user per browser. The stack is therefore a **static single-page app** — everything below follows from that one fact.

| Area | Technology |
|---|---|
| Build tool / app shell | **Vite** (static build; deployable to any static host) |
| UI library | React 19 |
| Language | TypeScript, `strict` mode (plus `noUncheckedIndexedAccess` — date-key maps are exactly where it pays) |
| Routing | None required: the nine tabs (§9) are app state, synced to the URL hash so dates/tabs are linkable and Back works. No router library. |
| Styling | Tailwind CSS |
| Component primitives | Radix UI (including the Popover primitive for the header category-level popover, §9) |
| State | One app store with **Zustand** over the repository layer (§13.1); repository owns persistence, the store owns in-memory state. No other global state library. |
| Persistence | `localStorage` via the repository + Zod-validated load (§13). Realistic data is compact (completions are grouped by date), so quota is a handled edge (§13.2), not a design driver. *Migration path if quota ever bites: IndexedDB via Dexie behind the same repository interface — a storage swap, not a rewrite.* |
| Charts | Recharts, **lazy-loaded with the Analytics/XP tabs only**, so chart weight never counts against the < 3 s initial-load budget (§15). The heatmap is hand-rendered (CSS grid), not a chart component. |
| Icons | Lucide React |
| Date utilities | date-fns plus `@date-fns/tz` (or equivalent) — all date-key math is done explicitly in `Settings.homeTimezone`, never in the device's ambient timezone |
| Data and forms | Zod (schemas are the single source for storage/import validation *and* their TypeScript types), React Hook Form with the Zod resolver |
| PWA | `vite-plugin-pwa` — installable, fully offline. Recommended: a daily-use, local-only app is the textbook PWA case. |
| Testing | **Vitest** + React Testing Library (unit/component); Playwright optional for the §16 workflows end-to-end |
| Tooling | Node 20 LTS or later, pnpm, ESLint + Prettier |

### 14.1 What was dropped from the v1 stack, and why

- **Next.js — dropped.** Its value is server rendering, server components, API routes, and SEO; Deebadoo uses none of them. Keeping it would mean paying framework complexity (and "use client" friction throughout) for a purely client-side app. Vite produces the same React app as plain static files.
- **TanStack React Query — dropped.** It manages *server* state and caching; there is no server (§13.4 already forbade it as a second state source). Zustand + the repository covers all state in this app.
- **Jest — replaced by Vitest.** Same testing API and React Testing Library pairing, but native to Vite: no separate transform/config stack to maintain.

### 14.2 Deployment: Vercel (user decision, 2026-11-30)

- **Host: Vercel.** The Vite build deploys as a static site — Vercel has a first-class Vite preset (build command `pnpm build`, output directory `dist`). Choosing Vercel is **not** a reason to switch back to Next.js: Vercel hosts static/Vite apps natively, and §14.1's reasoning is unchanged.
- Because tab state lives in the URL hash (§14), there are no client-side routes for the server to resolve — no SPA rewrite/fallback configuration is needed.
- Vercel provides HTTPS by default, which the PWA (§14) requires; the service worker and install prompt work on both desktop and mobile browsers at the same URL.
- A custom domain is optional and changes nothing in the app — **except** that localStorage is scoped to the origin: deploying first under a `*.vercel.app` URL and later moving to a custom domain means the browser treats it as a different app with empty storage. Pick the final URL/domain before real use, or plan an Export → Import move (§10) when switching.
- **Access is public for now (D-33):** no password or Vercel deployment protection. Anyone opening the URL gets their own empty, local instance — no user's data is exposed, because data never leaves each visitor's own browser (§14.3). Revisit gating only if cloud sync (parked, §14.3) is ever reopened, at which point auth exists anyway.

### 14.3 What Vercel deployment does *not* do: sync data (decided: local-only for now)

Deploying to Vercel makes the **app** reachable from the user's PC and phone anywhere. It does **not** make the **data** follow them. Under the local-only design (§13), localStorage lives in each device's browser: habits completed on the phone are invisible on the PC, and the two devices' data will diverge if both are used independently.

**Decision (user, 2026-11-30, D-26): the spec stays local-only for this release.** Multi-device sync is out of scope (§1.1). The practical consequences are accepted and must be visible to the user in the app:

- In practice, one device is the primary record; other devices are read/convenience access or hold their own separate data.
- The only transfer mechanism is manual Export on one device → Import (Merge, §10.4) on the other.
- Onboarding and Settings must state plainly that data is stored per device/browser and does not sync (§1.2 disclosure covers this; the wording must mention devices explicitly).

*Parked for a future version, not designed here:* a free, secure sync path was evaluated and exists — Supabase free tier (hosted Postgres + provider-managed auth + Row Level Security, syncing the §10.1 payload as a JSONB document, offline-first). Reopening sync means reopening this section, §1's scope table, and §13 — as a deliberate new decision, not an incremental add-on.

### 14.4 The one caveat

This recommendation assumes the codebase is early enough that switching shells is cheap — which the v1 document's own migration notes suggest. If a substantial, working Next.js implementation already exists, do **not** rewrite it for stack purity: Next can ship this app as a static export, and the cost of staying is complexity, not capability. The non-negotiables either way are the parts that protect data and math: Zod-validated persistence, the single calculation implementation (§3.7), and derived-never-stored XP (§7.6).

Internal code organization (`components/` vs `src/features/`) remains an implementation matter, not a requirement of this spec — with the §3.7 exception.

---

## 15. Quality requirements (testable)

- **Performance:** initial load to interactive < 3 s on a mid-tier laptop, current Chrome, with a reference dataset of 20 habits and 2 years of completions, on a local production build.
- **Responsive:** all Core flows usable at 360 px width and at desktop widths; no horizontal scrolling on Checklist at 360 px.
- **Browsers:** last two major versions of Chrome, Edge, Firefox, and Safari. Graceful degradation = Core data operations (create, complete, import, export) still work if visual effects (blur, animation) are unavailable.
- **Accessibility:** WCAG 2.2 AA for Core flows; every completion control operable by keyboard alone with a visible focus indicator; charts have a text/table alternative conveying the same numbers; components build on Radix UI primitives.
- **Errors:** every data operation (save, import, export, reset) shows a loading state where it can take > 300 ms and a recoverable error state on failure; no operation fails silently.
- **Testing:** unit tests for all of §6, §7 (including the §7.4 worked examples verbatim), §8 formulas, and §10 merge/migration rules; component tests for habit CRUD, completion toggling, and the import preview. Minimum 80% line coverage in `lib/` calculation and import/export modules.

---

## 16. User workflows

### 16.1 First use
1. Open the application; onboarding (§11) runs, including the local-data disclosure.
2. Open Habits, create a habit with category, tags, difficulty, frequency, estimated time.
3. Return to Checklist, mark completions.
4. Review XP and Analytics as activity accumulates.

### 16.2 Daily completion
1. Open Checklist (defaults to today).
2. Review outstanding habits (§6.1).
3. Complete habits individually or via bulk completion.
4. Progress, XP, streak, and level feedback reflect the recompute (§7.6).

### 16.3 Historical entry
1. Navigate to a past date or week.
2. Add or remove completions for that date.
3. Heatmap, statistics, and XP update via recompute. Future dates are not offered (§2).

### 16.4 Backup and restore
1. Export (§10.2) and keep the JSON file.
2. To restore: Import / Export tab → select file → review preview, conflicts, and rejections → choose Replace or Merge → confirm.

### 16.5 Summons
1. Complete a habit in Checklist to earn Duel Points once for that habit/date.
2. Open Summons and review the active banner's cost, base rarity weights, and Secret Rare guarantee.
3. Open a five-card pack when the wallet has enough points; each summon is revealed in a focused full-screen sequence that can be skipped.
4. Review the pulls and collection; duplicates are retained as additional copies.
5. Claim login, Battle Pass, and achievement rewards; dismantle extra copies into rarity shards and craft cards from the loaded catalog.

## 17. Summons and personal card collection

This feature is a local, personal-use collectible loop. It does not represent official Yu-Gi-Oh! booster contents or odds, and it does not provide card gameplay, trading, real-money purchases, accounts, or cloud sync.

### 17.1 Duel Points

- Duel Points are a separate virtual currency. Existing XP and levels remain replay-derived and unchanged (§7).
- A newly added manual completion earns **25 Duel Points** once per habit/date pair, including manually backfilled past dates. A permanent transaction ID (`completion:<habitId>:<date>`) prevents earning again after removal/re-addition.
- Removing a completion claws back the exact amount from its original `habit-completion` transaction once, using `clawback:completion:<habitId>:<date>`. The original earning remains in the audit ledger. If already spent, the wallet may be negative. Re-adding the same completion does not re-award points. Imported completions without a matching earning transaction do not trigger a clawback. Importing the transaction ledger transfers prior earned, spent, and clawed-back balance.
- New accounts start with 0 Duel Points. The displayed wallet balance is the sum of its transactions.

### 17.2 Packs and collection

- One pack costs **100 Duel Points** and contains **five distinct printings**. A printing cannot appear twice in the same pack; duplicates across packs are kept.
- A ten-pack bundle costs **900 Duel Points**, records one debit and ten normal pack results (50 cards), and guarantees at least one Super Rare or better. The banner must contain both a Secret Rare (for sequential pity) and an SR+ printing; otherwise the purchase is unavailable and does not debit points. Secret Rare pity advances exactly as if the ten packs were opened sequentially.
- Base per-card rarity weights are Common 60%, Rare 25%, Super Rare 10%, Ultra Rare 4%, and Secret Rare 1%. These are app-defined selection weights, not actual first-edition pack odds. Short Print maps to the Common pool; Super Short Print maps to Rare.
- Each banner tracks the number of consecutive packs opened without a Secret Rare. If the previous nine packs on that banner had no Secret Rare, the tenth pack guarantees one; any Secret Rare resets that banner's counter to zero. The active banner displays its counter and the base weights before a pull.
- A due guarantee requires at least one Secret Rare printing in the selected catalog. If none is available, the app surfaces the limitation and does not charge for a pack that cannot satisfy the guarantee.
- The default experience uses original placeholder cards in a practice banner and grants new collections five bundled LOB sample printings, separate from pack history and wallet transactions. Players can select an enabled local card set as a summon banner; each banner draws only from that set. Banner state and card collection are local; there are no paid pulls.
- Opening a pack records one debit and one pack result together. A ten-pack bundle records one 900-DP debit and ten pack records sharing a bundle ID. An invalid draw or insufficient balance does not charge the wallet.
- The wallet is shown persistently in the header with a gem-like Duel Points treatment. It remains free and in-app only. A negative balance is displayed as-is; summons are unavailable until the balance covers the price.
- Pack opening uses an animated sealed-pack reveal, a rarity-scaled card reveal, and a Skip action. Advancing is user-controlled without a forced wait; Skip shows all saved results immediately. Reduced motion disables animation.
- Collection counts include the starter sample and are derived from recorded pack results. History and collection are local-only.
- The binder can search by card name, set code, or rarity and paginates results; summon history is also paginated newest-first so larger collections do not require rendering every card and pack at once.
- Select a binder card to open an immersive, one-card detail view with its full card image, card text, available stats, set and rarity, edition status, and owned copy count. Zoom the image, browse adjacent cards, and close with Escape; focus and background scrolling are restored.
- Card frames use progressively brighter, animated foil treatments from Common through Secret Rare. Reduced-motion preferences disable the shine and modal entrance animations.

### 17.3 Catalog and first-edition status

- The practice banner uses original placeholders. The generated local set catalog enables **Legend of Blue Eyes White Dragon (LOB)** by default; five LOB sample cards are included in the initial collection.
- Group source printings by set name while preserving each printing's set code. Summon and collection views use each enabled set's generated local artwork, with card text and stats from the source data where available and links to source pages.
- The YGOPRODeck response currently exposes LOB set names, set codes, and rarity, but not whether a physical printing is First Edition or Unlimited. Such cards must be labelled **edition unknown**; the app must not claim first-edition authenticity based on LOB membership alone. Use a separate verified source or user-supplied catalog before adding that distinction.
- Unsupported catalog responses or rarities are surfaced as errors; the app does not silently substitute a different set.

### 17.4 Persistence and portability

- `CardGameData` stores wallet transactions (including completion clawbacks, login rewards, Battle Pass rewards, and achievement rewards), opened packs with their banner IDs and optional bundle IDs, a per-banner count of packs since the last Secret Rare, starter and season card IDs, login and Battle Pass progress, and crafting transactions. Collection counts include starter cards, season cards, pack results, crafted cards, and subtract dismantled copies.
- Stored app schema is v3. Older v2/v3 state receives safe defaults for newly added reward fields without dropping existing habits, wallet transactions, pulls, or collection copies. Shards are derived from the crafting transaction ledger, so merge deduplicates crafting actions by ID.
- Export format v3.0 includes card-game state and pity progress. Replacing with an older v2.0 export resets that state; merging a v2.0 export leaves it unchanged. Merge deduplicates card and crafting transactions and opened packs by ID, unions earned collection IDs, retains the higher imported/current pity count per banner, and preserves the highest login streak.

### 17.5 Login rewards, Battle Pass, achievements, and crafting

- Daily login rewards are manually claimed for the current home-timezone date only. Consecutive claims pay **100, 150, 200, 250, 300, 300, 300 Duel Points** for streak days 1–7; a missed day resets the current streak to 1 on the next claim. The best streak is retained for the seven-day achievement.
- The free Battle Pass uses calendar-month seasons in the home timezone. A newly recorded completion in the current month awards **10 Battle Pass XP** once per habit/date ID. The 30 tiers require 50 XP each (1,500 XP total); tiers pay 25 DP, 50 DP at multiples of 3, 100 DP at multiples of 5, and the season card at tier 30. Claims are manual and idempotent. Removing a completion does not retract already earned Battle Pass XP.
- Achievements are manual, one-time claims: 10/25/100 recorded habit check-ins (50/100/250 DP), a seven-day best login streak (150 DP), 10/30 distinct owned printings (100/300 DP), and a first known Super Rare or higher printing (100 DP). Rewards use stable ledger IDs, so imports and repeated claims cannot pay twice. Claimed achievements stay claimed if later progress changes.
- Dismantling one extra copy of a printing grants one shard of its rarity; the player always keeps at least one copy. Crafting spends **5/10/20/40/80** shards for Common/Rare/SR/UR/Secret Rare and adds one chosen card from the currently loaded validated catalog. Both actions are confirmed in the UI and recorded with stable transaction IDs and timestamps. Shard balances derive from this ledger, and collection counts include crafted copies and remove dismantled copies.

---

## Appendix A — Decision log (what v2 changed, and why)

| # | Decision | v1 problem it fixes |
|---|---|---|
| D-1 | Stable UUIDs for all entities; names are display-only (§3.1) | v1 keyed history and mappings by habit name, so its own rename feature orphaned data. |
| D-2 | Max one completion per habit per date; all adds idempotent (§2) | v1 said "one or more per day" while its UI and storage implied a boolean — an XP-farming hole. |
| D-3 | Structured frequency is the only stored form; presets are shortcuts (§3.3) | v1 had two frequency representations with no rule for which wins. |
| D-4 | Local timezone for all date logic; week = Monday–Sunday (§2) | v1 never defined "today" or "week", the classic off-by-one source. |
| D-5 | Streaks defined per period, with current-period grace (§6.3) | v1's streak was only meaningful for daily habits. |
| D-6 | Consistency score defined as a 0–1 ratio over a trailing 28-day window; bonus = 150% × score (§7.1–7.2) | v1 used the score in its formula without ever defining it, with a coefficient that couldn't reach its own cap. |
| D-7 | Gap/comeback scaling capped at 20 days; first completion gets no gap bonus (§7.3) | v1 paid unbounded XP for long absences, contradicting its own "reward consistency" goal. |
| D-8 | Level costs are incremental; cumulative table published (§7.7) | v1's formula didn't say incremental vs cumulative. |
| D-9 | XP is derived by replay, never stored; edits apply retroactively and the UI says so (§3.7, §7.6) | v1 implied replay without stating the consequence for edits/deletes. |
| D-10 | XP attribution follows the *current* primary category; no primary → overall only (§7.5) | v1 never said what happens when the primary changes or is deleted. |
| D-11 | Delete = permanent with a cost-stating confirmation; Archive is the soft path (§4.4) | v1 had no deletion semantics for habits, categories, or tags. |
| D-12 | Every Analytics metric given a formula; "Insights" removed from Core (§8) | v1 named metrics (esp. completion rate) without denominators. |
| D-13 | Replace replaces *everything*; Merge rules and "conflict" defined exhaustively; validation all-or-nothing with size/count limits (§10) | v1 contradicted itself on replace scope and never defined conflict/duplicate. |
| D-14 | Stored data is schema-versioned and migrated, separately from export versioning; quota/corruption/multi-tab behaviour specified (§13) | v1 versioned only exports and was silent on storage failure. |
| D-15 | Notes quarantined as Planned, with a corrected type (habit link, single date) (§12) | v1's `HabitNote` had no habit link and the feature was half-in the navigation story. |
| D-16 | Quality targets made testable (device, dataset, browser versions, WCAG level, coverage floor) (§15) | v1's targets ("< 3 s", "accessible") could not be passed or failed. |
| D-17 | "Upload" tab renamed Import / Export; one implementation, header is a shortcut (§9) | v1 had three overlapping import/export entry points. |
| D-18 | Difficulty bounded to integer 1–5; estimated time defined as display-only minutes (§3.2, §4.3) | v1 left the XP multiplier unbounded and the time field unit-less and function-less. |
| D-19 | Future completions prohibited (§2) | v1's goals said "today or historical" but no requirement enforced it. |
| D-20 | React Query explicitly not a second state source (§13.4) | v1 claimed it was both in use and a future migration. |
| D-21 | Dark-only theme; the theme setting is removed (§1, §3.6, §11) — *user decision, 2026-11-30* | Appendix B Q1 in v2.0. |
| D-22 | No timed backup prompt; backup is a user action surfaced in onboarding, Settings, and the header (§1.2) — *user decision, 2026-11-30* | Appendix B Q2 in v2.0. |
| D-23 | Header shows overall XP/level; category levels hidden behind an accessible popover on that element (§9) — *user decision, 2026-11-30* | Appendix B Q3 in v2.0. |
| D-24 | Stack re-based on Vite + React SPA; Next.js and React Query dropped, Vitest replaces Jest (§14) | v1's stack carried a server framework and a server-state library for an app with no server. |
| D-25 | Deployment host is Vercel as a static Vite site; hash-based tabs need no rewrites; final origin must be chosen before real use (§14.2) — *user decision, 2026-11-30* | User wants access from PC and phone anywhere. |
| D-26 | Spec stays local-only; cloud sync out of scope for this release, with the Supabase path parked in §14.3 for a future deliberate reopening — *user decision, 2026-11-30* | Appendix B Q-1 in v2.1; per-device data accepted, manual Export → Merge is the transfer path. |
| D-27 | No quantity habits: one completion per habit per date stands; per-period target caps are day = 1, week ≤ 7, month ≤ 28 (§2, §3.3) — *user decision, 2026-11-30* | Appendix B Q-2; recording missed past days is backfill (D-32), not quantity. |
| D-28 | Scheduled days added: optional `scheduledDays`; offset-day completions count toward the period but earn ×0.5 XP (§3.3, §6, §7) — *user decision, 2026-11-30* | Appendix B Q-3; a 3x/Week habit has set days (e.g. Mon/Wed/Fri), not any-days. |
| D-29 | Archive fairness: `inactiveRanges` freeze expected accrual and protect streaks; a habit's first partial period is skipped (§4.4, §6.2) — *user agreed, 2026-11-30* | Appendix B Q-4. |
| D-30 | No reminders or notifications of any kind in this release (§1.1, §11) — *user decision, 2026-11-30* | Appendix B Q-5. |
| D-31 | Fixed home timezone: all date logic runs in `Settings.homeTimezone`, regardless of device location (§2, §3.6, §11) — *user decision, 2026-11-30* | Appendix B Q-6; travel no longer shifts "today". |
| D-32 | Unlimited historical backfill, consciously kept: no edit window (§4.5) — *user decision, 2026-11-30* | Appendix B Q-7; personal honour-system app, no leaderboard. |
| D-33 | Vercel deployment left public for now; gating revisited only if sync is reopened (§14.2) — *user decision, 2026-11-30* | Appendix B Q-8; no user data is exposed by a public URL under local-only storage. |
| D-34 | Free login and season rewards, one-time milestone payouts, and rarity-specific duplicate crafting are added to the local economy (§17.5) — *user decision, 2026-12-09* | Adds transparent long-term collection goals while retaining local-only data and no real-money purchases. |

## Appendix B — Open questions

**None.** Every question raised across the v2.0, v2.1, and second-review passes was resolved by the user on 2026-11-30: D-21, D-22, D-23 (theme, backup prompt, header), D-26 (local-only data), and D-27 through D-33 (quantity caps, scheduled days, archive fairness, reminders, home timezone, backfill, public deployment).

Any new ambiguity found during implementation is added here first, decided, and then built — not resolved silently in code.
