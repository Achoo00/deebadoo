import React from 'react';
import { render, screen } from '@testing-library/react';
import { DailyHabitsSidebar } from '../daily-habits-sidebar';
describe('DailyHabitsSidebar', () => {
  it('renders the daily habits sidebar', () => {
    render(
      <DailyHabitsSidebar
        habitStats={[]}
        habitData={{}}
        habitMappings={[]}
      />
    );

    // Check for the card title
    expect(screen.getByText("Today's Habits")).toBeInTheDocument();
    
    // Check for the empty state message
    expect(screen.getByText("No habits scheduled for today.")).toBeInTheDocument();
  });
});
