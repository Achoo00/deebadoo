# Full duel simulator feasibility review

**Reviewed:** 2026-12-09  
**Goal:** Assess a fully featured Yu-Gi-Oh! duel experience for Deebadoo. This review does not propose a simplified ATK-only battle.

## Current constraints

- Deebadoo is a static Vite/React app. Habit, collection, and wallet data stay in browser `localStorage`; there is no game server or account system.
- Current card objects contain display metadata and stats. They do not include executable card effects, a duel state machine, or a rules engine.
- The target remains browser-based and local-only, including mobile access. A separate native simulator would be a substantial change to that product shape.

## Candidate: EDOPro / OCGCore

Project Ignis describes EDOPro as an open-source automatic duel simulator. Its current source separates the client, OCGCore engine, card scripts/databases, and bot projects. OCGCore is a C++17 engine with an embedded Lua interpreter and a C API; a client creates a duel, supplies card data and scripts, processes engine messages, and returns player responses. The engine messages are binary and need a client-side adapter and user interface. [EDOPro](https://github.com/edo9300/edopro), [OCGCore API and build notes](https://github.com/edo9300/ygopro-core), [card scripts](https://github.com/ProjectIgnis/CardScripts), [WindBot Ignite](https://github.com/ProjectIgnis/windbot)

The current C API is a credible rules-engine candidate. Upstream build notes reviewed here do not document a browser target, but community work proves browser execution is technically possible: the Goat Format Simulator runs OCGCore in WebAssembly, including a fixed 1,685-card pool, Lua scripts, deck builder, and bots, in a single offline-capable page. That is a useful reference, not a drop-in solution for Deebadoo: it targets the historical Goat format and bundles its own data, scripts, adapter, UI, and bots. An independent `ocgcore-wasm` wrapper also exposes duel processing and responses to JavaScript. [Goat Format Simulator](https://cecco2003.github.io/goat-format-simulator/), [ocgcore-wasm](https://github.com/n1xx1/ocgcore-wasm)

EDOPro's repository says its core has diverged from other YGOPro forks and that its client is only one part of the simulator stack. Treat this as an integration project, not a dependency install.

The code and resources also have separate licensing terms. EDOPro and OCGCore are AGPL-3.0-or-later; card scripts and packaged assets have their own notices and redistribution rules. The project states it is not affiliated with or endorsed by Konami or Shueisha. Review those terms before distributing an embedded build. [EDOPro license and project notice](https://github.com/edo9300/edopro), [Distribution asset notices](https://github.com/ProjectIgnis/Distribution)

## Options

| Option | Fit | Main cost or risk |
|---|---|---|
| Compile OCGCore to WebAssembly and run it in a Web Worker | Best fit if the app must remain browser-only and local | Build and maintain the WASM wrapper, Lua/script/data loading, binary-message adapter, duel UI, and bot interface; browser/mobile performance must be tested. |
| Run a separate native EDOPro-compatible client | Reuses more of the existing simulator ecosystem | Not embedded in the Vite app, poor fit for phone access, and collection/deck integration would be separate. |
| Write a new rules engine in TypeScript | Direct control of UI and architecture | Not recommended for a full simulator: card effects, timing, chains, formats, and edge-case rulings amount to recreating the engine and script ecosystem. |

## Recommendation and next technical step

Run a bounded integration spike before designing battle screens. Start by inspecting the existing OCGCore WASM wrappers and Goat simulator adapter; compare their core revisions and licenses with the current EDOPro project. Then host the selected engine in a minimal page and verify this end-to-end slice:

1. Load the engine and a small set of legally usable card data/scripts.
2. Start a local two-player duel and process a normal summon, attack, and at least one effect/chain response.
3. Translate engine messages into a view state, submit user responses, and resume the duel.
4. Save and restore a duel snapshot or replay enough inputs to reproduce the same state.
5. Measure load time, memory, and responsiveness on desktop and a representative phone browser; test card-script/data delivery without relying on localStorage for a full catalog.

Also determine whether a usable single-player bot can run in the same browser architecture. WindBot Ignite is a separate C# project, so assume AI integration is unresolved until demonstrated. Do not connect duel outcomes to Duel Points or achievement rewards during this spike.

**Gate:** Continue with embedded duels only if the rules core, scripts, and a usable opponent can run reliably in supported browsers and the license/distribution review is acceptable. Otherwise, keep Deebadoo as the collection app and evaluate a separate simulator integration rather than writing a partial engine.

## Decisions needed before a full implementation plan

- Which rules format is authoritative: current TCG, current OCG, or a fixed historical format?
- Is the first complete mode PvE against an AI, local two-player, or both?
- Must every card in the existing binder be duel-legal, or does the duel use a separately validated deck catalog?
- Should the simulator share Deebadoo's local collection/decks, and should duels award any progression?
- What are the minimum supported devices and acceptable engine/script download size?

The answers affect engine compatibility, data distribution, UI scope, and whether this remains a static local app. Decide them after the feasibility spike, not while prototyping the reward loop.
