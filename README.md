# Deebadoo

Summon and collection RPG fueled by habit progress — built to **Deebadoo Spec v2.3** (`docs/SPEC.md`).
Client-side only: no backend, no account, all data in the browser's localStorage, per device.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests — includes the Spec §7.4 XP worked examples
npm run build      # production build into dist/
npm run preview    # serve the production build
```

Requires Node 20+.

## Background music

Put music files in `src/assets/music/`; that folder is gitignored. The app builds
a playlist from supported files in that folder, showing each filename in the
header player. Use Play/Pause, Stop, and Mute/Unmute. Add or remove files, then
restart the dev server or rebuild the app for the playlist to update. Files in
this ignored folder are included only in builds made from your local checkout.
Playback loops continuously by default; the animated equalizer beside Play
indicates when a track is playing.

Supported filename extensions: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.aac`, `.flac`,
`.opus`, and `.webm` (uppercase extensions are also recognized). Playback depends
on browser codec support: MP3, WAV, and AAC/M4A are the safest cross-browser
choices; OGG, Opus, FLAC, and WebM support varies by browser and operating system.

## Download YGOPRODeck card data

Run `npm run download-cards` to save the complete card catalog to
`data/ygoprodeck/cards.json` and each card's primary artwork to
`data/ygoprodeck/images/`. The script uses YGOPRODeck's documented API and stores
the results locally; existing image files are skipped on later runs.

Requests are made sequentially with at least 250 ms between starts (at most four
requests per second, below the API's published limit of 20 per second). Transient
rate-limit and server errors are retried, honoring `Retry-After` when provided.

The build groups enabled printings into summon sets and copies only their local
artwork into `public/card-sets/`, which is served by the game. The enabled set
list lives in `scripts/build-card-sets.mjs`; LOB is enabled by default. Add set
names there to expose more sets in the summon selector and collection binder.
The generated LOB catalog is a small app asset; generated images stay gitignored.
Run `npm run download-cards` to populate the local archive; the next dev or build
command regenerates the app-served artwork. Builds without local images fall back
to the source artwork URLs.

## Deploy to Vercel

This repo includes `vercel.json` (framework: Vite, build: `npm run build`, output: `dist`).

**Option A — Git (recommended):**
1. Push this project to a GitHub/GitLab/Bitbucket repo.
2. In Vercel: *Add New → Project*, import the repo. Settings are picked up from `vercel.json`.
3. Deploy. Pick your final domain **before** real use: localStorage is scoped to the
   origin, so switching domains later means an Export → Import move of your data.

**Option B — CLI:**
```bash
npm i -g vercel
vercel        # first deploy (preview)
vercel --prod # production
```

## Important: data is local-only (Spec D-26)

Deploying makes the **app** reachable from your PC and phone anywhere. It does **not**
sync your **data**: each device/browser keeps its own habits, XP, wallet, collection,
banner guarantee progress, and separate Grocery dataset in localStorage.
Move Deebadoo progress with **Export** on one device and **Import → Merge** on the
other (Import / Export tab). Grocery has its own export and Replace-only import under
Grocery → Settings & backup. A free, secure Supabase sync design is parked in Spec §14.3
for a future version.

## What's implemented

- Home dashboard with daily progress, habit/XP overview, and quick links to the most-used sections.
- Home remains the default destination. Summons is the primary collection experience: browse the active banner, see exact base rarity weights and per-banner pity, open a cinematic five-card pack, and manage the collection. Habits remain the free in-game currency/progression loop.
- All nine tabs: Summons; Home dashboard; Checklist (date navigation, bulk completion, heatmap, weekly summary),
  Analytics (per-habit metrics, category radar), XP (category/overall levels, how-XP-works),
  Habits (CRUD, archive with inactive ranges, delete with cost confirmation),
  Categories & Tags, Import / Export (preview, conflicts, merge/replace, legacy v1 migration),
  Settings (home timezone,
  reduce motion, reset, data disclosure).
- App hub with separate Deebadoo and Grocery areas; existing Deebadoo hash links continue to work.
- Grocery prototype: manual receipt text intake and review, per-store alias/ignore learning,
  item library, check-by inventory lots, automatic/manual shopping list, receipt/history,
  local-only settings, and a validated Replace-only grocery backup. Grocery uses a separate
  local-storage key and export format; receipt OCR and photo storage are not enabled.
- XP engine exactly per Spec §7: replay-derived, comeback capped at 20 days, streak and
  consistency bonuses, ×0.5 offset-day factor for scheduled habits, incremental level curve.
- Scheduled days (§3.3), per-period target caps (day 1 / week 7 / month 28), fixed home
  timezone for all date logic (D-31), unlimited backfill (D-32), dark-only cyberpunk theme.
- Header shows overall XP/level; category levels live behind the XP popover (D-23).
- Duel Points are separate from replay-derived XP and are earned once per newly recorded habit/date completion. Daily login rewards, a free monthly Battle Pass, and claimable one-time achievements add more transparent rewards. Packs cost 100 points and contain five distinct printings; the active banner displays its base rarity weights and guarantees a Secret Rare within 10 packs. The local-only economy has no real-money purchases.
- Collection milestones award 50–300 Duel Points for 10/25/100 habit check-ins, a seven-day login streak, 10/30 distinct printings, and a first SR+ printing. Achievement rewards are claimable once and recorded in the wallet ledger.
- Duplicate printings can be dismantled while preserving one copy, yielding one rarity shard per extra copy. Shards craft a chosen card from the loaded catalog for 5 Common, 10 Rare, 20 Super Rare, 40 Ultra Rare, or 80 Secret Rare shards. Crafting and dismantling are recorded in the local save and export.
- New collections start with five LOB sample cards and YGOPRODeck artwork; the sample does not count as a paid/opened pack. The practice banner uses original placeholders and can switch to LOB metadata, cropped art, full card images, text, and stats from YGOPRODeck, which does not identify First Edition vs Unlimited. Full-screen reveals, the searchable paginated binder, and zoomable one-card details use rarity-scaled foil borders and respect reduced-motion settings.
- Card-game state is included in v3 exports; existing v2 browser data migrates with habits and history preserved.
- Full keyboard shortcuts (§11): `t` today, `←`/`→` day navigation in Checklist, `n` new habit, `?` help.
- Animations: completion pop with a particle burst and card glow, XP chip pop on gains,
  a level-up toast, tab/page transitions, and hover/active micro-interactions throughout —
  all disabled when Reduce Motion is on (Settings) or the OS requests reduced motion.
- UI theme: near-black arena surfaces with restrained lime highlights, angular
  clipped frames, trading-card habit frames with a holographic foil sweep on hover,
  an LP-counter-style XP plaque, diamond heatmap cells, Cinzel/Rajdhani type.
- Resilience: an error boundary catches render crashes and offers a one-click backup
  export from storage (data survives; no white screen). XP replay is memoized on the
  data reference (`replayFor` in the store) so the four consumers share one computation.

## Layout

```
src/lib/      types, dates (home-timezone), engine (XP/stats), storage, io (import/export), store (Zustand)
src/components/  one component per tab + Home dashboard + HabitForm
src/grocery/  independent grocery domain, local storage, export/import, state, and pages
docs/SPEC.md  the governing specification (v2.3, decisions D-1…D-34)
docs/gacha_feature_playbook.md  collection-loop ideas and implementation status
docs/GACHA_ECONOMY_REVIEW.md  current DP source/sink budget scenarios
docs/DUEL_SIMULATOR_FEASIBILITY.md  browser integration review for a full duel engine
```

Grocery backup format `1.0` is a JSON object with `format: "deebadoo-grocery-export"`,
`version`, `exportedAt`, and `data`. The `data` object contains `schemaVersion`, `items`,
`lots`, `receipts`, `aliases`, `ignoreRules`, `manualShoppingEntries`,
`automaticShoppingEntries`, and `settings`. Receipt photos are never included.

test
