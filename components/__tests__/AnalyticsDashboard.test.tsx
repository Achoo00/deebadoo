import React from 'react';
import { render, screen } from '@testing-library/react';
import { AnalyticsDashboard } from '../analytics-dashboard';
import type { HabitStats } from '../../lib/types';
describe('AnalyticsDashboard', () => {
  it('renders the analytics dashboard with mock data', () => {
    const mockHabitStats: HabitStats[] = [
      {
        habitName: 'Exercise',
        totalCompletions: 10,
        weeklyFrequency: 3,
        daysSinceLastCompletion: 1,
        completionsThisMonth: 5,
        currentStreak: 3,
        longestStreak: 5,
        completionRate: 80,
      },
      {
        habitName: 'Read',
        totalCompletions: 20,
        weeklyFrequency: 5,
        daysSinceLastCompletion: 0,
        completionsThisMonth: 10,
        currentStreak: 10,
        longestStreak: 10,
        completionRate: 95,
      },
    ];

    const mockHabitData = {
      '2025-09-01': ['Exercise', 'Read'],
      '2025-09-02': ['Read'],
      '2025-09-03': ['Exercise'],
      '2025-09-04': ['Read'],
      '2025-09-05': ['Exercise', 'Read'],
      '2025-09-06': ['Read'],
    };

    render(
      <AnalyticsDashboard
        habitData={mockHabitData}
        habitStats={mockHabitStats}
        categories={[]}
        categoryXPStats={[]}
        habitXPStats={[]}
        habitMappings={[]}
        getCategoryById={jest.fn()}
      />
    );

    expect(screen.getByText(/key insights/i)).toBeInTheDocument();
  });
});
