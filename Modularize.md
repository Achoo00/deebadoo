# Refined Modularization Plan for Habit Tracker Web App

## 1. Project Structure

\`\`\`
/src
  /features
    /habits
      /components
      /hooks
      /store
      /service
      /types
    /analytics
      /components
      /hooks
      /store
      /service
      /types
    /settings
      /components
      /hooks
      /store
      /service
      /types
  /shared
    /ui             # Common UI components (Button, Card, Modal)
    /hooks          # Reusable hooks (useLocalStorage, useMediaQuery)
    /utils          # date-utils, validation, formatters
    /lib            # api-client, theme, logger, config
  /types            # Domain and DTO types
  /data             # Repository layer combining local & remote sources
  /tests            # Unit, integration, and e2e tests
\`\`\`

---

## 2. Feature-Based Architecture

Each feature (e.g., `habits`, `analytics`, `settings`) is **self-contained** with its own:

* Components (UI elements)
* Hooks (business logic)
* Store (Zustand state)
* Services (data access)
* Types (schemas, DTOs)

This minimizes cross-feature coupling and improves scalability.

---

## 3. Shared Layer

Reusable, cross-cutting concerns are stored in `/shared`:

* **UI:** Styled, composable components using Tailwind + shadcn/ui.
* **Hooks:** Common React hooks (e.g., `useLocalStorage`, `usePrefersDarkMode`).
* **Utils:** Generic functions for time formatting, randomization, XP curve calculations.
* **Lib:** Initialization/config (API clients, logging, theming).

---

## 4. Repository Layer

A **data abstraction** between services and stores for flexibility.

Example:

\`\`\`ts
// /data/habitRepository.ts
export const habitRepository = {
  async getAll() {
    const local = await habitLocal.getAll();
    const remote = await habitAPI.getAll();
    return mergeHabits(local, remote);
  },
  async save(habit) {
    await habitLocal.save(habit);
    return habitAPI.sync(habit);
  }
};
\`\`\`

This makes switching between APIs or adding offline sync effortless.

---

## 5. Type Management

Centralized and consistent typing:

* `/types/habit.ts` defines domain models.
* `/types/dto.ts` defines network representations.
* Use `zod` for schema validation and `z.infer` for TS safety.

---

## 6. Hook Conventions

Hooks follow clear patterns for discoverability and reuse:

* `useHabits()` – CRUD operations and reactive state.
* `useHabitForm()` – Controlled form logic.
* `useHabitAnalytics()` – Derived metrics and trend data.

Each feature exports its hooks via a barrel file for clean imports:

\`\`\`ts
export * from './useHabits';
export * from './useHabitForm';
\`\`\`

---

## 7. Data Fetching & Prefetching

Integrate **TanStack Query** or **SWR** for async data handling:

* Prefetch analytics data when the user hovers the Analytics tab.
* Use `suspense: true` for seamless transitions.

\`\`\`ts
const { data: habits } = useQuery(['habits'], habitRepository.getAll, {
  suspense: true,
  staleTime: 1000 * 60 * 5,
});
\`\`\`

---

## 8. Performance and Bundle Strategy

* **Bundle Budget:** Target <400 KB initial load.
* **Dynamic Imports:** Lazy load heavy libraries (e.g., Recharts).
* **Bundle Analyzer:** Add `next-bundle-analyzer` to monitor growth.
* **Code Splitting:** Each feature is bundled independently.

---

## 9. Error Handling & Logging

Wrap critical UI paths with error boundaries:

\`\`\`tsx
<ErrorBoundary fallback={<ErrorFallback />}>
  <HabitDashboard />
</ErrorBoundary>
\`\`\`

Use a shared `logger.ts` to unify console, Sentry, and dev logs:

\`\`\`ts
export const logger = {
  info: (...args) => console.info(...args),
  error: (err, ctx) => {
    if (process.env.NODE_ENV === 'production') sendToSentry(err, ctx);
    else console.error(err);
  }
};
\`\`\`

---

## 10. Testing Strategy

| Layer           | Framework        | Goal                      |
| --------------- | ---------------- | ------------------------- |
| **Utils**       | Vitest           | 100% coverage             |
| **Hooks**       | Testing Library  | Async/state testing       |
| **Components**  | Storybook + Jest | Snapshot & interaction    |
| **Integration** | Playwright       | Form and store syncing    |
| **E2E**         | Cypress          | Full flow + offline tests |

CI gates enforce coverage, linting, and type safety before merge.

---

## 11. Continuous Integration & Deployment

* **Tooling:** Turborepo or Nx for parallel builds.
* **CI/CD:** GitHub Actions for testing, linting, and deploy previews.
* **Hosting:** Vercel for automatic branch-based preview URLs.

---

## 12. Theming & Accessibility

* Theme switching via `next-themes` and CSS variables.
* Use `class-variance-authority` for dark/light variants.
* Ensure WCAG AA compliance with color contrast validation.

---

## 13. Offline Support (Future)

* IndexedDB storage via Dexie.js.
* Background sync using the Service Worker API.
* Pre-caching with Workbox for PWA readiness.

---

## 14. Analytics Insights Engine (Optional Future Module)

A smart insights engine can interpret data and display:

* “You’re most consistent on Mondays.”
* “Creativity habits increased 15% this month.”

Implemented as a background analyzer reading from the analytics store.

---
