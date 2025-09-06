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

    // Check for a key element in the component
    expect(screen.getByText(/daily neural tasks/i)).toBeInTheDocument();
  });
});
