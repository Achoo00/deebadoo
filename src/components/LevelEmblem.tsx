type LevelTier = 'bronze' | 'silver' | 'gold' | 'master'

function tierForLevel(level: number): LevelTier {
  if (level >= 20) return 'master'
  if (level >= 10) return 'gold'
  if (level >= 5) return 'silver'
  return 'bronze'
}

export default function LevelEmblem({ level, size = 22 }: { level: number; size?: number }) {
  const tier = tierForLevel(level)

  return (
    <span className={`level-emblem tier-${tier}`} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" focusable="false">
        <path className="level-emblem-outline" d="M5 3.5h14l3.5 6-10.5 11-10.5-11L5 3.5Z" />
        <path className="level-emblem-facet level-emblem-top" d="M5 3.5h14L16 9.5H8L5 3.5Z" />
        <path className="level-emblem-facet level-emblem-left" d="M1.5 9.5 8 9.5l4 11-10.5-11Z" />
        <path className="level-emblem-facet level-emblem-right" d="M16 9.5h6.5L12 20.5l4-11Z" />
        <path className="level-emblem-facet level-emblem-core" d="M8 9.5h8l-4 11-4-11Z" />
      </svg>
    </span>
  )
}
