import React from 'react';
import { render, screen } from '@testing-library/react';
import { WeeklyNavigation } from '../weekly-navigation';

describe('WeeklyNavigation', () => {
  it('renders the weekly navigation component', () => {
    render(
      <WeeklyNavigation
        habitStats={[]}
        habitData={{}}
        habitMappings={[]}
        onToggleCompletion={jest.fn()}
      />
    );

    // Check for a key element in the component
    expect(screen.getByText(/weekly temporal grid/i)).toBeInTheDocument();
  });
});
