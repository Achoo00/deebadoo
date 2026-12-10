import type { CSSProperties } from 'react'
import { todayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import {
  battlePassName,
  currentBattlePass,
  nextBattlePassTier,
  reachedTier,
  rewardLabel,
} from '../lib/battlePass'

export default function Home() {
  const data = useStore((state) => state.data)
  const today = todayKey(data.settings.homeTimezone)
  const habits = data.habits.filter((habit) => !habit.archived)
  const completedIds = new Set(data.completions[today] ?? [])
  const completedCount = habits.filter((habit) => completedIds.has(habit.id)).length
  const progress = habits.length ? Math.round(completedCount / habits.length * 100) : 0
  const battlePass = currentBattlePass(data.cardGame, today)
  const nextTier = nextBattlePassTier(battlePass)
  const reached = reachedTier(battlePass)
  const tierProgress = nextTier
    ? Math.min(100, battlePass.xp / nextTier.xpRequired * 100)
    : 100
  const nextReward = nextTier ? rewardLabel(nextTier.reward) : 'All tiers complete'

  return (
    <div className="home-dashboard simplified-home">
      <section className="home-core" aria-labelledby="home-progress-title">
        <div
          className={`summon-sigil${progress === 100 && habits.length > 0 ? ' is-complete' : ''}`}
          style={{ '--sigil-charge': `${progress}%`, '--sigil-charge-scale': `${0.9 + progress / 100 * 0.12}` } as CSSProperties}
          aria-hidden="true"
        >
          <svg className="sigil-rings" viewBox="0 0 400 400" fill="none">
            <circle className="sigil-ring sigil-ring-outer" cx="200" cy="200" r="166" />
            <circle className="sigil-ring sigil-ring-middle" cx="200" cy="200" r="136" />
            <circle className="sigil-ring sigil-ring-inner" cx="200" cy="200" r="101" />
            <path className="sigil-orbit sigil-orbit-a" d="M200 21 220 74 274 45 263 102 324 107 283 148 336 178 278 196 306 250 247 241 237 304 196 260 155 310 151 249 91 263 121 210 65 182 123 161 98 104 157 117 168 56 205 101Z" />
            <path className="sigil-orbit sigil-orbit-b" d="m200 76 26 76 77-25-42 69 61 52-82 2-9 81-43-69-68 45 24-78-75-34 77-26-16-81 63 53Z" />
            <path className="sigil-diamond" d="m200 112 68 88-68 88-68-88 68-88Z" />
            <path className="sigil-diamond-inner" d="m200 150 39 50-39 50-39-50 39-50Z" />
            <path className="sigil-cross" d="M200 38v43M200 319v43M38 200h43M319 200h43" />
            <circle className="sigil-node" cx="200" cy="34" r="4" />
            <circle className="sigil-node" cx="366" cy="200" r="4" />
            <circle className="sigil-node" cx="200" cy="366" r="4" />
            <circle className="sigil-node" cx="34" cy="200" r="4" />
          </svg>
          <span className="sigil-core"><i>◆</i></span>
        </div>

        <p className="home-kicker" id="home-progress-title">Daily progress</p>
        {habits.length ? (
          <a
            className="habit-progress-link"
            href="#checklist"
            aria-label={`${completedCount} of ${habits.length} active habits completed today. Open Field Log.`}
          >
            <span
              className="habit-progress-segments"
              role="progressbar"
              aria-label="Habit progress today"
              aria-valuemin={0}
              aria-valuemax={habits.length}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} of ${habits.length} habits complete`}
            >
              {habits.map((habit) => (
                <span
                  key={habit.id}
                  className={completedIds.has(habit.id) ? 'habit-progress-segment complete' : 'habit-progress-segment'}
                  aria-hidden="true"
                />
              ))}
            </span>
            <span className="habit-progress-count">{completedCount}<i>/</i>{habits.length}<small> complete</small></span>
          </a>
        ) : (
          <a className="habit-progress-empty" href="#habits">Add your first habit <span aria-hidden="true">→</span></a>
        )}
      </section>

      <a
        className="home-battle-pass battle-pass-dock"
        href="#summons"
        aria-label={`${battlePassName(battlePass.seasonId)} Battle Pass. ${nextReward}. Tier ${reached} of 30. Open Summons.`}
      >
        <span className="battle-pass-copy">
          <small className="eyebrow">Battle Pass · Tier {reached}/30</small>
          <strong>{nextTier ? `Next: ${nextReward}` : nextReward}</strong>
        </span>
        <span className="battle-pass-meter" aria-hidden="true">
          <span style={{ width: `${tierProgress}%` }} />
        </span>
        <span className="battle-pass-arrow" aria-hidden="true">→</span>
      </a>
    </div>
  )
}
