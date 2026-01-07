# Habit Tracker

A modern, intuitive habit tracking application built with Next.js, TypeScript, and Radix UI. Track your daily habits, monitor your progress, and build better routines.

[![Built with Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Radix UI](https://img.shields.io/badge/Radix_UI-191A1B?style=for-the-badge&logo=radix-ui&logoColor=white)](https://www.radix-ui.com/)

Backups folder: D:\Users\Andrew\Documents\Personal\Projects\Habit Tracker Export Backups

## Features

- Track daily, weekly, and monthly habits
- Visual progress tracking with analytics
- Customizable categories and tags
- Responsive design for all devices
- Dark/light mode support
- Keyboard shortcuts for power users

## Getting Started

### Prerequisites

- Node.js 18.0.0 or later
- npm or pnpm

### Installation

1. Clone the repository:
   \`\`\`bash
   git clone https://github.com/your-username/habit-tracker.git
   cd habit-tracker
   \`\`\`

2. Install dependencies:
   \`\`\`bash
   pnpm install
   # or
   npm install
   \`\`\`

3. Start the development server:
   \`\`\`bash
   pnpm dev
   # or
   npm run dev
   \`\`\`
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `pnpm dev` - Start the development server
- `pnpm build` - Build for production
- `pnpm start` - Start the production server
- `pnpm lint` - Run ESLint
- `pnpm test` - Run all tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report
- `pnpm test:update` - Update test snapshots

## Testing

This project uses Jest and React Testing Library for testing. To run the tests:

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage report
pnpm test:coverage

# Update test snapshots
pnpm test:update

# Run a specific test file
pnpm test path/to/test/file.test.tsx

# List all test names
pnpm test --listTests

# List tests with details (JSON format)
pnpm test --listTests --json
```

## Project Structure

- `/app` - Next.js app directory with pages and layouts
- `/components` - Reusable UI components
  - `/__tests__` - Test files for components
- `/lib` - Utility functions and types
  - `/__tests__` - Test files for utilities
- `/public` - Static assets

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
