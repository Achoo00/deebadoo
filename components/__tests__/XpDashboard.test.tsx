import React from 'react';
import { render, screen } from '@testing-library/react';
import { XPDashboard } from '../xp-dashboard';

describe('XPDashboard', () => {
  it('renders the XP dashboard', () => {
    const mockOverallLevel = {
      level: 1,
      currentLevelXP: 0,
      nextLevelXP: 100,
      progress: 0,
    };

    render(
      <XPDashboard
        categoryXPStats={[]}
        habitXPStats={[]}
        categories={[]}
        totalXP={0}
        overallLevel={mockOverallLevel}
        habitMappings={[]}
        getCategoryById={jest.fn()}
      />
    );

    // Check for a key element in the component
    expect(screen.getByText(/overall progress/i)).toBeInTheDocument();
  });
});
