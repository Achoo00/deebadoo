import React from 'react';
import { render, screen } from '@testing-library/react';
import { HabitCompletionInterface } from '../habit-completion-interface';
describe('HabitCompletionInterface', () => {
  it('renders the habit completion interface', () => {
    render(
      <HabitCompletionInterface
        habitStats={[]}
        categories={[]}
        habitMappings={[]}
        habitData={{}}
        onAddCompletion={jest.fn()}
        onRemoveCompletion={jest.fn()}
        onBulkComplete={jest.fn()}
        getCategoryById={jest.fn()}
      />
    );

    // Check for a key element in the component
    expect(screen.getByText(/habit completion/i)).toBeInTheDocument();
  });
});
