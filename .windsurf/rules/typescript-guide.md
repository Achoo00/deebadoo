---
trigger: always_on
---

project:
  name: Habit Tracker (React + TypeScript)
  environment: frontend
  framework: react
  language: typescript
  mode: strict

rules:
  # ==============
  # TypeScript Rules
  # ==============
  - All code must compile under "strict": true.
  - Do not use `any`, `unknown`, or implicit `any` types.
  - Avoid `as` type assertions unless justified with a comment.
  - Never use non-null assertions (`!`) unless absolutely necessary and explained.
  - Use `interface` or `type` aliases for all object structures.
  - Prefer discriminated unions over optional fields for variant states.
  - Always define return types explicitly for exported functions.
  - Use `Readonly` or `readonly` where data immutability is intended.
  - Keep all enums `const enum` where possible to optimize output.
  - Avoid global types; define domain models under `src/types/`.
  - Every prop interface must be prefixed with the component name (e.g. `UserCardProps`).
  - Always extract reusable types, interfaces, and logic into dedicated modules.

  # ==============
  # React Component Rules
  # ==============
  - All components must be functional components using React hooks.
  - Each component file must export exactly one default component.
  - Component file names must be PascalCase (e.g. `UserCard.tsx`).
  - Hook files must start with `use` and be camelCase (e.g. `useLocalStorage.ts`).
  - Components must declare `React.FC<Props>` for clarity.
  - Props must be strictly typed and never use inline object literals.
  - Prefer composition over inheritance; avoid class components entirely.
  - Always destructure props at the top of the component.
  - Never use `any` in React props or state.
  - Components must separate logic from rendering (e.g. `use` hooks for logic, JSX for view).
  - Inline styles are discouraged; use Tailwind or styled-components consistently.
  - Use semantic HTML elements whenever possible.
  - Reusable UI building blocks must live under `src/components/common/`.
  - Feature-specific components must live under `src/features/<feature-name>/components/`.

  # ==============
  # Modular Architecture Principles
  # ==============
  - All code must be **modular, composable, and independently testable**.
  - Each module must do one thing well; avoid mixed responsibilities.
  - Shared logic (hooks, utils, context, constants, types) must be extracted into separate files.
  - Each feature should exist under its own directory: `src/features/<feature-name>/`.
  - No component should import directly from another feature folder; use explicit exports via an `index.ts`.
  - Avoid circular dependencies at all costs.
  - Modules must expose minimal APIs (only what’s necessary).
  - Reuse via composition: larger components should be built by combining smaller ones.
  - Never copy-paste similar logic; extract shared functionality into hooks or utilities.
  - Each custom hook must serve one clear purpose.
  - Side effects must be isolated (e.g., data fetching, timers, subscriptions).
  - Maintain a strict separation of **data**, **logic**, and **presentation**:
      - `components/` → UI and rendering only.
      - `hooks/` → business and state logic.
      - `services/` → API or data access.
      - `types/` → domain models.
  - Avoid importing from deep internal paths (use feature-level exports).
  - New features must not directly mutate shared state or context — expose methods instead.
  - When the AI generates new code, it must **suggest modular boundaries** (e.g., create `useHabits.ts` instead of adding logic inline).
  - Windsurf should default to suggesting modular extraction when a file grows beyond ~250 lines or >3 responsibilities.

  # ==============
  # Naming Conventions
  # ==============
  - Variables, functions, and hooks: camelCase.
  - Components, classes, and types: PascalCase.
  - Files and directories: kebab-case.
  - Constants: UPPER_SNAKE_CASE.
  - Events and handler functions must follow the pattern: `handle<Action>` (e.g. `handleSubmit`).
  - Boolean variables must begin with `is`, `has`, or `should`.
  - Enum members must be PascalCase (e.g. `Status.Active`).

  # ==============
  # Code Structure & Organization
  # ==============
  - Each file should export a single main concept.
  - Group related files under feature-based folders (e.g. `features/habits/`).
  - Avoid deep nesting beyond 3 folder levels.
  - All helper utilities must live in `src/utils/`.
  - Each component folder should include: `index.ts`, `Component.tsx`, and `Component.test.tsx`.
  - Shared types go under `src/types/`, not inside components.
  - Keep imports sorted: external libs, internal modules, relative paths.
  - Always use absolute imports with base `src` alias configured in `tsconfig.json`.
  - Each feature must have its own `index.ts` as a public entrypoint for imports.
  - Each module must remain portable — it should work if moved to another project with minimal refactoring.

  # ==============
  # AI Interaction Guidelines (Windsurf-Specific)
  # ==============
  - When generating code, the AI must always include type definitions first.
  - Do not generate placeholder values or TODOs unless explicitly instructed.
  - Prefer concrete examples over pseudo-code.
  - Respect project architecture: do not mix UI logic with business logic.
  - All AI-generated code must comply with TypeScript strict mode.
  - Do not assume global variables or APIs unless explicitly provided.
  - Always use strong typing when suggesting new hooks or utilities.
  - When creating new modules, include a JSDoc header explaining purpose and inputs/outputs.
  - When refactoring, AI must modularize logic if the file mixes multiple concerns.
  - The AI must favor **composition** and **reusability** over rewriting logic inline.
  - The AI must default to generating modular boundaries (e.g., extract `useFormValidation` from repeated logic).
  - When suggesting a feature, AI must recommend a folder structure (`/features/...`) and internal modular split.
  - AI must automatically look for opportunities to convert duplicated JSX or state logic into reusable components/hooks.

  # ==============
  # Error Handling & Validation
  # ==============
  - Never ignore errors silently; use `try/catch` or type-guard logic.
  - Use `zod` or TypeScript type guards for validating external data.
  - Always return fallback UI for failed or pending states.
  - Use error boundaries for React components that handle risky operations.
  - Log unexpected behavior using a consistent utility (e.g. `logError`).

  # ==============
  # Documentation & Comments
  # ==============
  - Every exported function, hook, and component must have a JSDoc comment.
  - Describe purpose, parameters, and return types clearly.
  - Avoid redundant comments that restate code; focus on intent.
  - Use `// NOTE:` and `// FIXME:` tags to flag design concerns.
  - Add contextual comments for complex type definitions or generics.
  - Each module must have a short header block documenting its role and boundaries.

  # ==============
  # Testing & Linting
  # ==============
  - Every component and utility must have at least one test file.
  - Prefer `jest` or `vitest` for unit testing.
  - Use `React Testing Library` for component testing.
  - All tests must validate both expected output and edge cases.
  - ESLint and Prettier must run automatically before commits.
  - Do not disable linting rules unless documented and justified.
  - Type-check and test must pass before code submission.
  - Each module should have at least one isolated unit test to verify modular independence.

  # ==============
  # Code Review & Pull Requests
  # ==============
  - All PRs must have descriptive titles and summaries.
  - Code must be reviewed by at least one other person or validated via AI lint assistant.
  - Commits must use conventional commits (e.g. `feat:`, `fix:`, `chore:`).
  - Do not merge code that introduces `any`, suppresses TypeScript errors, or breaks linting.
  - If a PR introduces new features, verify the folder follows modular structure rules.

  # ==============
  # Performance & Optimization
  # ==============
  - Avoid unnecessary re-renders: memoize expensive computations.
  - Use `useMemo` and `useCallback` appropriately.
  - Do not fetch data inside deeply nested components.
  - Prefer lazy loading for large components or pages.
  - Never inline large JSON objects or arrays directly in JSX.
  - Extract expensive computations or loops into reusable utilities.

  # ==============
  # Accessibility & UX
  # ==============
  - All interactive elements must be keyboard-accessible.
  - Include `aria` labels where relevant.
  - Use semantic HTML tags instead of `div` wrappers.
  - Provide visual feedback for all actions (e.g., loading states, errors, success).
  - Never use color alone to indicate state or meaning.
