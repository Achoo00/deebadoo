export const DEEBADOO_TABS = [
  'home', 'checklist', 'analytics', 'xp', 'summons', 'collection', 'habits', 'categories', 'import-export', 'settings',
] as const
export type DeebadooTab = (typeof DEEBADOO_TABS)[number]

export const GROCERY_PAGES = [
  'inventory', 'shopping', 'receipt', 'items', 'history', 'settings',
] as const
export type GroceryPage = (typeof GROCERY_PAGES)[number]

export type AppRoute =
  | { area: 'hub' }
  | { area: 'deebadoo'; tab: DeebadooTab }
  | { area: 'grocery'; page: GroceryPage }

export function parseAppRoute(hash: string): AppRoute {
  const path = hash.replace(/^#/, '').replace(/^\/+|\/+$/g, '')
  if (!path || path === 'apps') return { area: 'hub' }
  if (path === 'cards') return { area: 'deebadoo', tab: 'summons' }
  if (DEEBADOO_TABS.includes(path as DeebadooTab)) return { area: 'deebadoo', tab: path as DeebadooTab }
  if (path === 'grocery') return { area: 'grocery', page: 'inventory' }
  if (path.startsWith('grocery/')) {
    const page = path.slice('grocery/'.length)
    if (GROCERY_PAGES.includes(page as GroceryPage)) return { area: 'grocery', page: page as GroceryPage }
  }
  return { area: 'hub' }
}

export function appRouteHash(route: AppRoute): string {
  if (route.area === 'hub') return 'apps'
  if (route.area === 'deebadoo') return route.tab
  return `grocery/${route.page}`
}
