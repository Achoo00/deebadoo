import { PACK_SIZE } from './cards'

export type RevealProgress =
  | { phase: 'pack'; revealedCount: 0 }
  | { phase: 'cards'; revealedCount: number }
  | { phase: 'complete'; revealedCount: typeof PACK_SIZE }

export function startReveal(reducedMotion: boolean): RevealProgress {
  return reducedMotion
    ? { phase: 'complete', revealedCount: PACK_SIZE }
    : { phase: 'pack', revealedCount: 0 }
}

export function advanceReveal(progress: RevealProgress): RevealProgress {
  if (progress.phase === 'complete') return progress
  if (progress.phase === 'pack') return { phase: 'cards', revealedCount: 1 }
  if (progress.revealedCount >= PACK_SIZE) return { phase: 'complete', revealedCount: PACK_SIZE }
  return { phase: 'cards', revealedCount: progress.revealedCount + 1 }
}

export function skipReveal(): RevealProgress {
  return { phase: 'complete', revealedCount: PACK_SIZE }
}
