import { describe, expect, it } from 'vitest'
import { advanceReveal, skipReveal, startReveal } from './packReveal'
import { PACK_SIZE } from './cards'

describe('pack reveal progression', () => {
  it('reveals cards one at a time before reaching the completed state', () => {
    let progress = startReveal(false)
    expect(progress).toEqual({ phase: 'pack', revealedCount: 0, totalCards: PACK_SIZE })

    for (let count = 1; count <= PACK_SIZE; count++) {
      progress = advanceReveal(progress)
      expect(progress).toEqual({ phase: 'cards', revealedCount: count, totalCards: PACK_SIZE })
    }

    expect(advanceReveal(progress)).toEqual({ phase: 'complete', revealedCount: PACK_SIZE, totalCards: PACK_SIZE })
  })

  it('can skip directly to all pulls and starts complete with reduced motion', () => {
    const firstCard = advanceReveal(startReveal(false))
    expect(skipReveal()).toEqual({ phase: 'complete', revealedCount: PACK_SIZE, totalCards: PACK_SIZE })
    expect(startReveal(true)).toEqual({ phase: 'complete', revealedCount: PACK_SIZE, totalCards: PACK_SIZE })
    expect(advanceReveal({ phase: 'complete', revealedCount: PACK_SIZE, totalCards: PACK_SIZE })).toEqual({
      phase: 'complete',
      revealedCount: PACK_SIZE,
      totalCards: PACK_SIZE,
    })
    expect(firstCard).toEqual({ phase: 'cards', revealedCount: 1, totalCards: PACK_SIZE })
  })

  it('supports a skippable 50-card bundle reveal', () => {
    const progress = startReveal(false, 50)
    expect(progress.totalCards).toBe(50)
    expect(skipReveal(progress.totalCards)).toEqual({ phase: 'complete', revealedCount: 50, totalCards: 50 })
    expect(startReveal(true, 50)).toEqual({ phase: 'complete', revealedCount: 50, totalCards: 50 })
  })
})
