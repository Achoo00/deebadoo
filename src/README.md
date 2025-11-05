# Source Directory Structure

This directory contains the modularized codebase following feature-based architecture.

## Structure

- `/features` - Feature modules (habits, analytics, settings)
  - Each feature is self-contained with components, hooks, types, and services
- `/shared` - Reusable cross-cutting concerns
  - `/ui` - Common UI components
  - `/hooks` - Reusable React hooks
  - `/utils` - Generic utility functions
- `/types` - Domain and DTO type definitions
- `/data` - Repository layer for data access abstraction

## Import Patterns

\`\`\`typescript
// Feature imports
import { useHabits } from '@/features/habits'
import { AnalyticsDashboard } from '@/features/analytics'

// Shared imports
import { Button, Card } from '@/shared/ui'
import { useLocalStorage } from '@/shared/hooks'
import { formatDateKey } from '@/shared/utils'

// Type imports
import type { HabitData, HabitMapping } from '@/types'
\`\`\`

## Migration Status

- [x] Project structure created
- [ ] Habits feature migration
- [ ] Analytics feature migration
- [ ] Settings feature migration
- [ ] Shared utilities migration
- [ ] Repository layer implementation
- [ ] Update imports across codebase
