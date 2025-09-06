import React from 'react';
import { render, screen } from '@testing-library/react';
import { HeatmapCalendar } from '../heatmap-calendar';
describe('HeatmapCalendar', () => {
  it('renders the heatmap calendar', () => {
    render(
      <HeatmapCalendar
        habitData={{}}
        habitStats={[]}
      />
    );

    // Check for a key element in the component
    expect(screen.getByText(/habit heatmap/i)).toBeInTheDocument();
  });
});
