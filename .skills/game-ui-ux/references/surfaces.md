# Other Surfaces

## Title screen and first launch

- **The title screen is the first place, not a splash.** Show the world, with one action in focus: "Continue" by default for returning players, "Start" for new ones.
- **Readability first:** on first launch, ask for language, subtitle and text size, and brightness or safe-area calibration before anything else. The player can't enjoy what they can't read.
- **Consent and accounts:** keep those flows short and plain (SKILL.md §1.1 exemption). Defer account creation until it is actually needed, where possible.

## Loading

- **Show the world, not a bar on black.** Use art, lore, or tips relevant to the player's current progress, never random tips about systems not yet unlocked.
- **Honest progress:** progress indicators reflect real progress — avoid the fake "stuck at 99%" hold; if a step genuinely has no measurable progress, show an indeterminate indicator instead.
- **Short loads:** for loads under about a second, avoid flashing a loading screen at all. Hold the previous frame or crossfade.
- **Never load mid-ceremony.** Preload reward reveals.

## Dialogue and choice

- **Who's speaking:** a speaker name and portrait, and a text box with strong contrast against any background.
- **Advancing:** press to finish the line, press again to advance. Offer auto-advance, fast-forward, skip of already-read text, and a backlog or history.
- **Choices:** show consequence hints only where the design intends them. Timed choices get an untimed accessibility option.
- **Subtitles** follow the accessibility reference.

## Tooltips and comparison

- **Triggers:** hover after a short delay on mouse, focus plus a dedicated button on controller, long-press on touch.
- **Equipment comparison:** show deltas against what is currently equipped, with a sign and an icon (▲ +12), not colour alone.
- **Keywords:** keywords inside tooltips expand in place (nested tooltips or a glossary panel), so the player never leaves the screen to learn a term.

## Multiplayer and social

- **Lobby:** shows each player's ready state, loadout, and connection.
- **Party status:** stays in a fixed position.
- **Matchmaking:** shows status and an estimated wait, can always be cancelled, and doesn't block the hub.
- **Non-verbal communication:** contextual ping systems let players coordinate without voice.
- **Safety tools:** chat can be turned off and filtered; report and block are reachable in two steps from a player's name.

## Saves

- **Autosave indicator:** a fixed corner, small. Warn "don't turn off" only where that's actually true.
- **Save slots:** show a screenshot, location, playtime, and real-world timestamp.
- **Overwrite:** an irreversible action with proportional friction (SKILL.md §5.1).

## Online and error states

- **What each error says:** disconnects, maintenance, version mismatches, and failed purchases each say what happened, why, and what to do next (SKILL.md §5.4). Keep the fiction's voice but use plain-language causes.
- **Protect progress:** never lose progress silently. Queue offline actions and sync later where possible, and say when that has happened.
- **Purchases:** a failed purchase states clearly whether the player was charged.
- **Scheduled maintenance:** announce it on the hub in advance, within the badge budget.
