# Real-World Loops: Rewards Earned From Real-Life Actions

Applies when currency, progress, or rewards come from things the player does outside the game: tasks, habits, exercise, study, sleep. Reference points include *Habitica*, *Finch*, *Pokémon Sleep*, and *Zombies, Run!*.

**The core reframe:** real life is the main game, and the app is where it gets celebrated. The UI has two jobs with opposite speeds:

- **Logging** is the most frequent action in the product.
- **Conversion** is the bridge moment where effort becomes reward.

## Logging is a working surface

- **Speed:** checking off a task takes one tap from the hub, and adding a task takes one short screen. Logging is never more than two taps from opening the app.
- **Fast-entry features:** quick-add, recurring tasks, templates, and checking off directly from the hub's list or a notification.
- **Forms are fine:** a text field is legitimate here (SKILL.md §1.2). Style it in the fiction, keep it short, and never slow it down.
- **No ceremony** in logging itself beyond a crisp check-off with a sound and haptic.

## Conversion is the signature ceremony

- **Legible cause:** "Ran 5 km → 120 Sigils" appears on screen, so the player connects effort to reward.
- **Scale by significance:**
  - A single check-off gets a quick burst (currency flying into the fixed counter).
  - The end of a day, a week, or a big task gets a fuller moment.
  - A pull funded by a week of effort can carry the full rarity-before-identity reveal.
- **Make it feel earned:** the game's best visual moment is the one that ties real effort to reward, so design that moment with the most care.

## The hub

The centre of action is **today**: what's left and what it will earn, alongside the collection's centrepiece. Pull, collection, and duel are destinations around it. The game layer is one tap away but never stands between the player and logging.

## No guilt, ever

Real life has bad weeks, illness, and holidays, and an app that punishes them gets deleted, or worse, makes someone feel bad about a hard week.

- **Neutral misses:** a missed or overdue task is a neutral state. It never uses the `danger` colour, which is reserved for irreversible actions.
- **Streaks:** count accumulation (total days, best run) rather than threatening loss. Rest days or streak freezes exist by default.
- **Nothing decays:** earned currency, cards, and progress never decay or expire because the player was away.
- **Kind copy:** "Welcome back. Here's where you left off," never "You missed 6 days."

## Pressure converts into real life

In a normal gacha, a limited banner pressures players to spend. Here it pressures them to do more tasks, or to fake them, before a deadline. Surface these as decisions, with that warning:

- How long limited banners run, and whether pity carries over
- Whether countdowns appear anywhere near the logging surface (default: no)
- Whether there is a daily earning soft cap, so the loop rewards doing tasks rather than doing unbounded amounts of them

## Trust and verification (decisions to surface)

- **Self-report vs verification:** self-report is the norm (health-API data, photos, timers are the alternatives). Never build UI that implies the player is lying. Where verification exists, it is a bonus, not a gate.
- **Task value:** who sets each task's currency value, the player or the system? Player-set values invite inflation.
- **Farming:** whether repeated trivial tasks are capped or have diminishing returns.
- **Buying the effort currency:** whether premium money can buy the currency meant to represent effort, which undermines the loop.
- **PvP fairness:** if earned cards matter against other players, whoever logs more (or lies more) gains power. Consider casual vs ranked formats, power-capped modes, or AI-only duels.

## Notifications are real-life interruptions

- **Player-controlled:** the player schedules reminders and chooses how many. Default to few, with quiet hours.
- **The check-off tension, stated plainly:** a notification you can check a task off from (see Fast-entry features, above) is an interruption by design. It is only acceptable because the player scheduled it — never send an actionable notification the player didn't ask for.
- **Never** push banner promotions, "your streak is in danger", or pull urges.
- **Badge budget:** applies doubly here (SKILL.md §9).

## Privacy

Task text may involve health, therapy, money, or relationships, so it is private by default. Anything visible to others (duel profile, friends) is opt-in and shows a category or an aggregate ("12 tasks this week"), never the contents.

## Checklist addendum

1. A task can be logged within two taps of opening the app.
2. Every reward shows which real action caused it.
3. Nothing decays or expires because the player was away.
4. No countdowns or limited-time pressure on the hub or the logging surface.
5. Notifications are opt-in, scheduled by the player, and never promotional.
6. Task contents are private by default.
