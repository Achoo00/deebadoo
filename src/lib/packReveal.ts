import { PACK_SIZE } from './cards'

export type RevealProgress =
  | { phase: 'pack'; revealedCount: 0; totalCards: number }
  | { phase: 'cards'; revealedCount: number; totalCards: number }
  | { phase: 'complete'; revealedCount: number; totalCards: number }

export function startReveal(reducedMotion: boolean, totalCards = PACK_SIZE): RevealProgress {
  return reducedMotion
    ? { phase: 'complete', revealedCount: totalCards, totalCards }
    : { phase: 'pack', revealedCount: 0, totalCards }
}

export function advanceReveal(progress: RevealProgress): RevealProgress {
  if (progress.phase === 'complete') return progress
  if (progress.phase === 'pack') return { phase: 'cards', revealedCount: 1, totalCards: progress.totalCards }
  if (progress.revealedCount >= progress.totalCards) {
    return { phase: 'complete', revealedCount: progress.totalCards, totalCards: progress.totalCards }
  }
  return { phase: 'cards', revealedCount: progress.revealedCount + 1, totalCards: progress.totalCards }
}

export function skipReveal(totalCards = PACK_SIZE): RevealProgress {
  return { phase: 'complete', revealedCount: totalCards, totalCards }
}
