export const useHabitData = jest.fn(({ onConfigurationsLoad } = {}) => {
  // Call the onConfigurationsLoad callback if provided
  if (onConfigurationsLoad) {
    onConfigurationsLoad({});
  }
  
  return {
    habitData: {},
    habitStats: [],
    isLoading: false,
    error: null,
    fileName: null,
    processFile: jest.fn(),
    resetData: jest.fn(),
    addCompletion: jest.fn(),
    removeCompletion: jest.fn(),
    bulkComplete: jest.fn(),
    addHabit: jest.fn(),
    removeHabit: jest.fn(),
    editHabitName: jest.fn(),
    // Add the missing properties
    setHabitData: jest.fn(),
    setHabitStats: jest.fn(),
  };
});
