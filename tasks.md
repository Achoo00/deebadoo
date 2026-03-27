# Habit Tracker Web App - Task List

## 🟡 Not Completed / In Progress
- [x] Overhaul frequency tags and use a value instead of a string for calculations
- [ ] Habit management features pending:
  - [ ] Edit habit names (partially working)
  - [ ] Fix habit configuration (habitMappings) persistence after page refresh
- [ ] Testing & Documentation improvements:
  - [ ] Create/update documentation
  - [ ] Update PRD file
- [x] Expanded Habit Statistics feature (Analytics Tab):
  - [x] Create data processing functions to calculate total completions for each habit broken down per week, per month, and per year
  - [ ] Implement UI inside the Analytics tab to display these detailed total completion metrics for each habit
- [ ] New "Notes" Tab feature:
  - [ ] Create a new "Notes" tab in the application
  - [ ] Implement a data schema to save and persist note entries
  - [ ] Build a UI to create and display notes that contain a text block, a date range, and a description
  - [ ] Modify the heatmap calendar to display a visual indicator/flag on months that have an associated note
- [ ] Fix editing categories and tags of habits not persisting and modifying
- [x] Add a button in the checklist tab that lets you view only uncompleted habits


## ✅ Completed
- [x] UI/UX improvements pending:
  - [x] Remove slide-up animation on hover
  - [x] Create a horizontal colored progress bar in the Daily Focus sidebar (Checklist tab) that fills up and transitions from red to green as tasks are completed
  - [x] Add UI feedback (progress bars) for individual habit completion, bulk completion, and data uploads
- [x] Better name for the app
- [x] Estimated Completion Time feature:
  - [x] Update `habit.schema.ts` to include an `estimatedTime` property (e.g., duration in minutes or string)
  - [x] Modify the habit creation and edit forms to allow users to set the estimated time
  - [x] Update the UI (habit cards/list items) to display the estimated completion time
  - [x] Update the categories tab to include being able to edit completion time
- [x] Heatmap Completion Ratio feature:
  - [x] Add a structured frequency field to `habitSchema` (e.g., `{ period: 'week', target: 3 }`) to easily calculate expected completions instead of parsing string tags
  - [x] Develop logic to calculate "expected completions" based on this new structured frequency mechanism
  - [x] Modify the total completions label below the heatmap calendar in the main todo tab to format as "Actual / Expected"

### Core Features & Navigation
- [x] The checklist tab should be the home page
- [x] Heatmap calendar should be on the same page as the checklist tab
- [x] Categories and configure tab should be in the settings tab
- [x] In the temporal grid tab there should be a ui component that allows you to go through each week (sunday to saturday) of the month which gives you an overview of the tasks you have completed that week as well as the ones you have not completed
- [x] In temporal grid, add a graph trend line that shows completion rate per week
- [x] Neural interface improvements:
  - [x] Compress habit display while maintaining information
  - [x] Re-add "last completed" time display (e.g., "5 days ago")
  - [x] Add progress to each habit based on their tag (ex: Tag: Daily, Habit: Floss 50% (15/30)). This should apply to Weekly, Monthly, 2x/Week, 3x/Week, 4x/Week
- [x] Daily habits sidebar:
  - [x] Add UI component showing outstanding habits for the day in the neural interface
  - [x] Fix sidebar not updating outstanding habits
  - [x] Keep display minimal (just habit names)
- [x] Estimated Completion Time core functionality:
  - [x] Update `habit.schema.ts` to include an `estimatedTime` property (e.g., duration in minutes or string)
  - [x] Modify the habit creation and edit forms to allow users to set the estimated time
  - [x] Update the UI (habit cards/list items) to display the estimated completion time

### Data Management & XP Integrations
- [x] Add import preview before confirmation
- [x] Handle data conflicts and duplicates
- [x] Support backward compatibility with older export formats
- [x] Add export button
- [x] Fix Export Data button (in background top right) not responding when clicked
- [x] Link task completion to corresponding XP categories
- [x] Verify radar chart is linked to category level
- [x] Optimize large dataset handling
- [x] Implement data caching strategies
- [x] Implement data backup/recovery features
- [x] Add data validation throughout the app

### Habit Management
- [x] Add ability to create new habits
- [x] Implement habit removal functionality
- [x] Add habit name editing capabilities
- [x] Create predefined frequency tags (Daily, Weekly, Monthly, 2x/Week, 3x/Week, 4x/Week)
- [x] Implement habit configuration management

### UI/UX Improvements
- [x] Improve mobile responsiveness
- [x] Add loading states and animations
- [x] Implement dark mode support
- [x] Add keyboard shortcuts
- [x] Improve accessibility (ARIA labels, screen reader support)
- [x] Add user onboarding/tutorial
- [x] Implement settings/preferences page
- [x] Apply cyberpunk theme with neon accents and glitch effects
- [x] Add explanatory notes and tooltips throughout the application
- [x] Document XP calculation details in relevant UI components
- [x] Add tooltips for complex features and calculations
- [x] Create a help section explaining core mechanics
- [x] Ensure consistent terminology across all user-facing text
- [x] Document level progression and scaling formulas

### Performance & Technical QA
- [x] Add error boundaries and error handling
- [x] Optimize bundle size and loading times
- [x] Add unit tests for core functionality
  - [x] Create tests for main features

## Future Enhancements
- [ ] Implement habit sharing and social features
- [ ] Create habit streaks and achievements
- [ ] Add data synchronization across devices
- [ ] Implement habit scheduling and recurring patterns
- [ ] Add habit dependency tracking (habit chains)
- [ ] Be able to click any point on the Weekly completion Rate Trend graph and navigate to that week which will be shown in the weekly temporal grid
- [ ] Heatmap calendar improvements:
- [ ] Add visual indicators for single habit selection
- [ ] Improve habit completion visualization (better visual feedback)
- [ ] Cyberpunk theme completion:
- [ ] Research cyberpunk design inspiration (Pinterest)
- [ ] Generate AI descriptions for design elements
- [ ] Refine visual design
- [ ] Add animations
- [ ] Be able to export configurations for each habit to JSON (categories, tags, difficulty)