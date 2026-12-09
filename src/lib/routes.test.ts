import { describe, expect, it } from 'vitest'
import { appRouteHash, parseAppRoute } from './routes'

describe('app routing', () => {
  it('keeps existing Deebadoo hash links working', () => {
    expect(parseAppRoute('#checklist')).toEqual({ area: 'deebadoo', tab: 'checklist' })
    expect(appRouteHash({ area: 'deebadoo', tab: 'home' })).toBe('home')
  })

  it('opens the app hub for the root and unknown hashes', () => {
    expect(parseAppRoute('')).toEqual({ area: 'hub' })
    expect(parseAppRoute('#not-a-page')).toEqual({ area: 'hub' })
    expect(appRouteHash({ area: 'hub' })).toBe('apps')
  })

  it('routes grocery pages independently', () => {
    expect(parseAppRoute('#grocery')).toEqual({ area: 'grocery', page: 'inventory' })
    expect(parseAppRoute('#grocery/history')).toEqual({ area: 'grocery', page: 'history' })
    expect(appRouteHash({ area: 'grocery', page: 'shopping' })).toBe('grocery/shopping')
  })
})
