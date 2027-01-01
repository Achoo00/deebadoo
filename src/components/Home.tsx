import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { prettyDate, todayKey } from '../lib/dates'
import { useStore } from '../lib/store'
import { dailyLoginStatus } from '../lib/dailyLogin'
import { PACK_COST, walletBalance } from '../lib/cards'
import gemNodeArtwork from '../assets/theme/gem-node.webp'
import {
  battlePassName,
  currentBattlePass,
  nextBattlePassTier,
  reachedTier,
  rewardLabel,
} from '../lib/battlePass'

const AZIMUTH_TICKS = Array.from({ length: 72 }, (_, index) => {
  const angle = (index * 5 * Math.PI) / 180
  const major = index % 6 === 0
  const inner = major ? 232 : 240
  const outer = 248
  return {
    key: index,
    major,
    x1: +(260 + Math.cos(angle) * inner).toFixed(2),
    y1: +(260 + Math.sin(angle) * inner).toFixed(2),
    x2: +(260 + Math.cos(angle) * outer).toFixed(2),
    y2: +(260 + Math.sin(angle) * outer).toFixed(2),
  }
})

const MILESTONE_NODES = [
  { threshold: 25, cx: 260, cy: 52, label: '25%' },
  { threshold: 50, cx: 468, cy: 260, label: '50%' },
  { threshold: 75, cx: 260, cy: 468, label: '75%' },
  { threshold: 100, cx: 52, cy: 260, label: '100%' },
]

function ArenaParticles({
  complete,
  reduceMotion,
  burstSignal,
}: {
  complete: boolean
  reduceMotion: boolean
  burstSignal: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const burstRef = useRef(0)

  useEffect(() => {
    if (burstSignal > 0) burstRef.current = 1
  }, [burstSignal])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reduceMotion || prefersReduced) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let width = 0
    let height = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    observer?.observe(canvas)

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.037 + 0.04) % 1,
      y: (i * 0.131 + 0.08) % 1,
      size: 1.6 + (i % 3) * 0.9,
      speed: 0.00018 + (i % 5) * 0.00005,
      drift: ((i % 2 === 0 ? 1 : -1) * (0.00005 + (i % 3) * 0.00003)),
      alpha: 0.22 + (i % 4) * 0.12,
      gold: complete ? i % 2 === 0 : i % 5 === 0,
    }))

    let lastTime = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - lastTime)
      lastTime = now
      if (!document.hidden) {
        const boost = burstRef.current
        if (boost > 0) burstRef.current = Math.max(0, boost - dt * 0.0018)

        ctx.clearRect(0, 0, width, height)
        for (const mote of motes) {
          const mult = 1 + boost * 4.5
          mote.y -= mote.speed * dt * mult
          mote.x += mote.drift * dt * mult
          if (mote.y < -0.05) mote.y = 1.05
          if (mote.x < -0.05) mote.x = 1.05
          if (mote.x > 1.05) mote.x = -0.05

          const px = mote.x * width
          const py = mote.y * height
          const s = mote.size * (1 + boost * 0.45)
          const alpha = Math.min(0.95, mote.alpha + boost * 0.35)
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate(Math.PI / 4)
          ctx.fillStyle = mote.gold
            ? `rgba(245, 197, 66, ${alpha})`
            : `rgba(76, 195, 255, ${alpha})`
          ctx.fillRect(-s / 2, -s / 2, s, s)
          ctx.restore()
        }
      }
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(rafId)
      observer?.disconnect()
    }
  }, [complete, reduceMotion])

  return <canvas className="arena-particles" ref={canvasRef} aria-hidden="true" />
}

export default function Home() {
  const data = useStore((state) => state.data)
  const today = todayKey(data.settings.homeTimezone)
  // Daily progress counts today's (daily) missions only — weekly/monthly
  // missions live on their own Field Log tabs and must not inflate it.
  const habits = data.habits.filter((habit) => !habit.archived && habit.frequency.period === 'day')
  const completedIds = new Set(data.completions[today] ?? [])
  const completedCount = habits.filter((habit) => completedIds.has(habit.id)).length
  const progress = habits.length ? Math.round(completedCount / habits.length * 100) : 0
  const isComplete = progress === 100 && habits.length > 0

  const duelPoints = walletBalance(data.cardGame.transactions)
  const packsReady = Math.max(0, Math.floor(duelPoints / PACK_COST))
  const loginStatus = dailyLoginStatus(data.cardGame.dailyLogin, today)

  const battlePass = currentBattlePass(data.cardGame, today)
  const nextTier = nextBattlePassTier(battlePass)
  const reached = reachedTier(battlePass)
  const tierProgress = nextTier
    ? Math.min(100, battlePass.xp / nextTier.xpRequired * 100)
    : 100
  const nextReward = nextTier ? rewardLabel(nextTier.reward) : 'All tiers complete'

  const coreRef = useRef<HTMLElement>(null)
  const [pulseCount, setPulseCount] = useState(0)
  const [isPulsing, setIsPulsing] = useState(false)
  const pulseTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current)
  }, [])

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (data.settings.reduceMotion) return
    const el = coreRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const nx = (event.clientX - rect.left) / rect.width - 0.5
    const ny = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(nx * 7).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(-ny * 7).toFixed(2)}deg`)
    el.style.setProperty('--px', `${(nx * 14).toFixed(1)}px`)
    el.style.setProperty('--py', `${(ny * 14).toFixed(1)}px`)
  }

  const handlePointerLeave = () => {
    const el = coreRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
    el.style.setProperty('--px', '0px')
    el.style.setProperty('--py', '0px')
  }

  const triggerOverdrivePulse = () => {
    setPulseCount((c) => c + 1)
    setIsPulsing(true)
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current)
    pulseTimer.current = window.setTimeout(() => setIsPulsing(false), 750)
  }

  const sparkAngle = (-90 + (progress / 100) * 360) * (Math.PI / 180)
  const sparkX = +(260 + Math.cos(sparkAngle) * 208).toFixed(2)
  const sparkY = +(260 + Math.sin(sparkAngle) * 208).toFixed(2)

  return (
    <div className="home-dashboard simplified-home">
      <section
        ref={coreRef}
        className="home-core"
        aria-labelledby="home-progress-title"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <ArenaParticles
          complete={isComplete}
          reduceMotion={data.settings.reduceMotion}
          burstSignal={pulseCount}
        />
        <div className="arena-horizon-grid" aria-hidden="true" />
        <svg className="reference-arcane-watermark" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="400" cy="250" r="238" />
          <circle cx="400" cy="250" r="330" />
          <circle cx="400" cy="250" r="290" strokeDasharray="4 6" />
          <line x1="60" y1="250" x2="740" y2="250" />
          <line x1="400" y1="20" x2="400" y2="480" />
        </svg>

        <div className="home-hud-bar">
          <div className="home-hud-cell">
            <span className={isComplete ? 'home-hud-status is-complete' : 'home-hud-status'}>
              ◆ FIELD STATUS // {isComplete ? 'SYNCED' : 'ACTIVE'}
            </span>
            <small>{prettyDate(today)}</small>
          </div>
          <div className="home-hud-cell home-hud-right">
            <span className="home-hud-metric">
              <b>{loginStatus.streak}D</b> LOGIN STREAK
            </span>
            {packsReady >= 1 ? (
              <a className="packs-ready-button" href="#summons" aria-label={`${packsReady} ${packsReady === 1 ? 'pack' : 'packs'} ready — go to Summons`}>
                ◆ {packsReady} {packsReady === 1 ? 'PACK' : 'PACKS'} READY →
              </a>
            ) : (
              <small>0 PACKS READY</small>
            )}
          </div>
        </div>

        <div
          className={`summon-sigil${isComplete ? ' is-complete' : ''}${isPulsing ? ' is-pulsing' : ''}`}
          style={{ '--sigil-charge': `${progress}%`, '--sigil-charge-num': progress, '--sigil-charge-scale': `${0.9 + progress / 100 * 0.14}` } as CSSProperties}
          onClick={triggerOverdrivePulse}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerOverdrivePulse() } }}
          aria-label={`Resonance core at ${progress} percent. Activate for resonance pulse.`}
        >
          <div className="sigil-radar-sweep" aria-hidden="true" />
          <div className="sigil-shockwave" key={pulseCount} aria-hidden="true" />

          <svg className="sigil-rings" viewBox="0 0 520 520" fill="none" aria-hidden="true">
            {/* Corner Reticle Brackets */}
            <g className="sigil-reticles">
              <path className="sigil-reticle" d="M22 68 V22 H68" />
              <path className="sigil-reticle" d="M452 22 H498 V68" />
              <path className="sigil-reticle" d="M498 452 V498 H452" />
              <path className="sigil-reticle" d="M68 498 H22 V452" />
            </g>

            {/* Layer 1: Outer Azimuth Ticks & Segmented Arcs */}
            <g className="sigil-layer sigil-layer-back">
              <circle className="sigil-ring sigil-ring-outer" cx="260" cy="260" r="248" />
              <g className="sigil-azimuth">
                {AZIMUTH_TICKS.map((t) => (
                  <line
                    key={t.key}
                    className={t.major ? 'sigil-tick major' : 'sigil-tick'}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                  />
                ))}
              </g>
              <circle className="sigil-ring sigil-ring-brackets" cx="260" cy="260" r="224" />
            </g>

            {/* Layer 2 & 3: Orbital Arc Satellites, Astrolabe, Hex-Lattice & Milestone Nodes */}
            <g className="sigil-layer sigil-layer-mid">
              <circle className="sigil-ring sigil-ring-middle" cx="260" cy="260" r="192" />
              <circle className="sigil-ring sigil-ring-inner" cx="260" cy="260" r="154" />

              {/* Comet-tail orbital satellites */}
              <g className="sigil-satellite sigil-satellite-a">
                <circle className="sigil-satellite-trail" cx="260" cy="260" r="208" />
                <circle className="sigil-satellite-head" cx="260" cy="52" r="3.6" />
              </g>
              <g className="sigil-satellite sigil-satellite-b">
                <circle className="sigil-satellite-trail gold" cx="260" cy="260" r="172" />
                <circle className="sigil-satellite-head gold" cx="432" cy="260" r="3.2" />
              </g>

              <polygon
                className="sigil-hex sigil-hex-a"
                points="260,72 423,166 423,354 260,448 97,354 97,166"
              />
              <polygon
                className="sigil-hex sigil-hex-b"
                points="260,96 402,178 402,342 260,424 118,342 118,178"
              />
              <path
                className="sigil-orbit sigil-orbit-a"
                d="M260 56 L296 154 L398 118 L362 220 L464 260 L362 300 L398 402 L296 366 L260 464 L224 366 L122 402 L158 300 L56 260 L158 220 L122 118 L224 154 Z"
              />
              <path
                className="sigil-orbit sigil-orbit-b"
                d="M260 106 L369 151 L414 260 L369 369 L260 414 L151 369 L106 260 L151 151 Z"
              />

              {/* Milestone Nodes (25 / 50 / 75 / 100%) */}
              {MILESTONE_NODES.map((node) => {
                const lit = progress >= node.threshold && habits.length > 0
                return (
                  <circle
                    key={node.label}
                    className={lit ? 'sigil-milestone is-lit' : 'sigil-milestone'}
                    cx={node.cx}
                    cy={node.cy}
                    r={lit ? 5.5 : 3.5}
                  />
                )
              })}

              {/* Progress Charge Leading Spark */}
              {progress > 0 && progress < 100 && (
                <circle className="sigil-charge-spark" cx={sparkX} cy={sparkY} r="4.5" />
              )}
            </g>

            {/* Layer 4 & 5: Data-Driven Habit Pips & Inward Energy Conduits */}
            <g className="sigil-layer sigil-layer-front">
              <path className="sigil-diamond" d="M260 132 L352 260 L260 388 L168 260 Z" />
              <path className="sigil-diamond-inner" d="M260 176 L316 260 L260 344 L204 260 Z" />

              {/* Inward pulsing energy conduits */}
              <line className="sigil-conduit" x1="260" y1="52" x2="260" y2="196" />
              <line className="sigil-conduit" x1="468" y1="260" x2="324" y2="260" />
              <line className="sigil-conduit" x1="260" y1="468" x2="260" y2="324" />
              <line className="sigil-conduit" x1="52" y1="260" x2="196" y2="260" />

              {/* Orbital Habit Pips */}
              {habits.map((habit, idx) => {
                const angle = (-90 + (idx / Math.max(1, habits.length)) * 360) * (Math.PI / 180)
                const cx = +(260 + Math.cos(angle) * 154).toFixed(2)
                const cy = +(260 + Math.sin(angle) * 154).toFixed(2)
                const done = completedIds.has(habit.id)
                return (
                  <g key={habit.id} className={done ? 'sigil-habit-pip is-done' : 'sigil-habit-pip'}>
                    <title>{`${habit.name} — ${done ? 'Complete' : 'Pending'}`}</title>
                    <circle className="sigil-habit-halo" cx={cx} cy={cy} r={done ? 9 : 6} />
                    <image className="sigil-habit-gem" href={gemNodeArtwork} x={cx - 8} y={cy - 8} width="16" height="16" preserveAspectRatio="xMidYMid meet" />
                  </g>
                )
              })}
            </g>
          </svg>

          {/* Layer 6: Faceted Gyroscopic Crystal Core */}
          <span className="sigil-core" aria-hidden="true">
            <span className="reference-core-gem" />
            <span className="sigil-core-ring-outer" />
            <span className="sigil-core-ring" />
            <span className="sigil-core-sheen" />
            <i>◆</i>
          </span>

          {/* Segmented habit ring: one segment per daily habit, lit when done */}
          {habits.length > 0 && (
            <svg className="sigil-segment-ring" viewBox="0 0 520 520" aria-hidden="true">
              {habits.map((habit, idx) => {
                const seg = 360 / habits.length
                const gap = Math.min(6, seg * 0.18)
                const a0 = (-90 + idx * seg + gap / 2) * Math.PI / 180
                const a1 = (-90 + (idx + 1) * seg - gap / 2) * Math.PI / 180
                const r = 244
                const x0 = +(260 + Math.cos(a0) * r).toFixed(2)
                const y0 = +(260 + Math.sin(a0) * r).toFixed(2)
                const x1 = +(260 + Math.cos(a1) * r).toFixed(2)
                const y1 = +(260 + Math.sin(a1) * r).toFixed(2)
                const done = completedIds.has(habit.id)
                return (
                  <path
                    key={habit.id}
                    className={done ? 'sigil-segment is-lit' : 'sigil-segment'}
                    d={`M ${x0} ${y0} A ${r} ${r} 0 ${seg - gap > 180 ? 1 : 0} 1 ${x1} ${y1}`}
                  />
                )
              })}
            </svg>
          )}
          {/* Reference emblem layers: glow, web, dashed spin ring, burst */}
          <span className="sigil-glow" style={{ opacity: 0.03 + 0.2 * progress / 100 }} aria-hidden="true" />
          <svg className="sigil-web" viewBox="0 0 520 520" aria-hidden="true" style={{ opacity: isComplete ? 1 : 0.15 + 0.6 * progress / 100 }}>
            <circle cx="260" cy="260" r="169" />
            <path d="M260 91 L406 345 L114 345 Z M260 429 L114 175 L406 175 Z" />
          </svg>
          <svg className="sigil-spin-ring" viewBox="0 0 520 520" aria-hidden="true">
            <circle cx="260" cy="260" r="192" />
          </svg>
          {isComplete && <span className="sigil-burst" key="burst" aria-hidden="true" />}
          {/* Center gem fills with completion fraction */}
          <span className="sigil-gem" aria-hidden="true">
            <span className="sigil-gem-fill" style={{ height: `${progress}%` }} />
            <span className="sigil-gem-facet" />
          </span>
        </div>

        <div className="home-console-bar">
          <p className="home-kicker" id="home-progress-title">Daily progress</p>
          {habits.length ? (
            <div className="home-console-row">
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
              <a
                className={isComplete ? 'btn home-field-cta' : 'btn secondary home-field-cta'}
                href={isComplete ? '#summons' : '#checklist'}
              >
                {isComplete ? 'Complete day · Summon →' : 'Open Field Log →'}
              </a>
            </div>
          ) : (
            <div className="home-empty-state">
              <p className="muted">The field is quiet — no missions on the board yet. Add your first habit and today's resonance starts charging.</p>
              <a className="btn home-field-cta" href="#habits">Add your first habit <span aria-hidden="true">→</span></a>
            </div>
          )}
        </div>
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
