// Mock the hooks first (they'll be hoisted to the top)
jest.mock("../hooks/useImportExport", () => ({
  useImportExport: jest.fn()
}));

jest.mock("../hooks/useImport", () => ({
  useImport: () => ({
    validateFile: jest.fn().mockResolvedValue({ isValid: true, data: { habits: [], categories: [] } }),
    executeImport: jest.fn().mockResolvedValue(undefined),
    isImporting: false,
    progress: 0,
  })
}));

jest.mock("../hooks/useExport", () => ({
  useExport: () => ({
    exportData: jest.fn().mockResolvedValue(undefined),
    isExporting: false,
    progress: 0,
  })
}));

// Mock the components
jest.mock("../components/ImportTab", () => {
  const MockImportTab = (props: any) => (
    <div data-testid="import-tab">
      <input
        type="file"
        id="import-file"
        data-testid="import-file"
        onChange={(e) => e.target.files?.[0] && props.onFileSelect(e.target.files[0])}
        accept=".json"
      />
      {props.isImporting && <div>Importing...</div>}
    </div>
  );
  return {
    __esModule: true,
    default: jest.fn(MockImportTab)
  };
});

jest.mock("../components/ExportTab", () => {
  const MockExportTab = (props: any) => (
    <div data-testid="export-tab">
      <button 
        onClick={props.onExport} 
        disabled={props.isExporting}
        aria-label={props.isExporting ? "Exporting data" : "Export data"}
        data-testid="export-button"
      >
        {props.isExporting ? "Exporting..." : "Export Data"}
      </button>
    </div>
  );
  return {
    __esModule: true,
    default: jest.fn(MockExportTab)
  };
});

jest.mock("../components/ImportPreview", () => {
  const MockImportPreview = (props: any) => (
    <div data-testid="import-preview">
      <button 
        onClick={props.onImport} 
        disabled={props.isImporting}
        data-testid="confirm-import"
      >
        {props.isImporting ? "Importing..." : "Confirm Import"}
      </button>
      <button 
        onClick={props.onCancel} 
        disabled={props.isImporting}
        data-testid="cancel-import"
      >
        Cancel
      </button>
    </div>
  );
  return {
    __esModule: true,
    ImportPreview: jest.fn(MockImportPreview)
  };
});

// Import the actual components for type information
import * as ImportTabModule from '../components/ImportTab';
import * as ImportPreviewModule from '../components/ImportPreview';
import type { ImportExportData, ImportMode } from '../types';

// Now import the modules after setting up mocks
import { render, screen, waitFor, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImportExportManager from "../components/ImportExportManager";
import { useImportExport } from "../hooks/useImportExport";

// Type the mock functions
const mockImportTab = jest.mocked(ImportTabModule.default);
const mockImportPreview = jest.mocked(ImportPreviewModule.ImportPreview);

// Set up mock functions
const mockSetActiveTab = jest.fn();
const mockSetImportMode = jest.fn();
const mockSetImportPreview = jest.fn();
const mockSetExportData = jest.fn();
const mockResetImport = jest.fn();

// Create a mock implementation that can be modified in tests
const mockUseImportExport = jest.mocked(useImportExport).mockImplementation(() => ({
  activeTab: 'import',
  importPreview: null,
  importMode: 'merge',
  exportData: null,
  setActiveTab: mockSetActiveTab,
  setImportMode: mockSetImportMode,
  setImportPreview: mockSetImportPreview,
  setExportData: mockSetExportData,
  resetImport: mockResetImport,
}));

describe("ImportExportManager", () => {
  const mockOnImport = jest.fn().mockImplementation(() => Promise.resolve());
  const mockOnExport = jest.fn().mockResolvedValue({ habits: [], categories: [] });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders import and export tabs", () => {
    render(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Check that the tabs are rendered
    expect(screen.getByRole("tab", { name: /import/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /export/i })).toBeInTheDocument();
    
    // Check that the ImportTab component was rendered
    expect(mockImportTab).toHaveBeenCalled();
    
    // Check that the file input is present
    expect(screen.getByTestId("import-file")).toBeInTheDocument();
  });

  it("switches between import and export tabs", async () => {
    render(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Click export tab
    const exportTab = screen.getByRole("tab", { name: /export/i });
    await userEvent.click(exportTab);
    
    // Should show export tab content
    expect(screen.getByTestId("export-tab")).toBeInTheDocument();
    
    // Click import tab
    const importTab = screen.getByRole("tab", { name: /import/i });
    await userEvent.click(importTab);
    
    // Should show import tab content
    expect(screen.getByTestId("import-tab")).toBeInTheDocument();
  });

  it("handles file selection and shows import preview", async () => {
    const testData = { habits: [], categories: [] };
    const file = new File([JSON.stringify(testData)], 'habits.json', { type: 'application/json' });
    
    render(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Simulate file selection through the file input
    const fileInput = screen.getByTestId("import-file") as HTMLInputElement;
    
    // Create a mock file list
    const fileList = {
      0: file,
      length: 1,
      item: (index: number) => (index === 0 ? file : null),
    };
    
    // Trigger the change event with the mock file list
    await act(async () => {
      // Use Object.defineProperty to set the files property
      Object.defineProperty(fileInput, 'files', {
        value: fileList,
        writable: true
      });
      
      // Trigger the change event
      fireEvent.change(fileInput);
    });
    
    // Should show import preview
    await waitFor(() => {
      expect(screen.getByTestId("import-preview")).toBeInTheDocument();
    });
  });

  it("handles export functionality", async () => {
    render(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Switch to export tab
    const exportTab = screen.getByRole("tab", { name: /export/i });
    await userEvent.click(exportTab);
    
    // Click export button
    const exportButton = screen.getByTestId("export-button");
    await userEvent.click(exportButton);
    
    // Should call onExport
    await waitFor(() => {
      expect(mockOnExport).toHaveBeenCalledTimes(1);
    });
  });

  it("shows loading state during import", async () => {
    // Mock a slow import
    const slowImport = jest.fn(
      () => new Promise<void>((resolve) => setTimeout(resolve, 100))
    );
    
    const testData = { habits: [], categories: [] };
    const file = new File([JSON.stringify(testData)], 'test.json', { type: 'application/json' });
    
    // Set up the initial mock for useImportExport
    mockUseImportExport.mockImplementation(() => ({
      activeTab: 'import',
      importPreview: { 
        isValid: true, 
        errors: [],
        warnings: [],
        data: { 
          version: '1.0.0',
          exportDate: new Date().toISOString(),
          metadata: {
            totalHabits: 0,
            totalCompletions: 0,
            dateRange: { 
              start: new Date().toISOString().split('T')[0], 
              end: new Date().toISOString().split('T')[0] 
            }
          },
          habitData: {},
          categories: [],
          tags: [],
          habitMappings: [],
          settings: {}
        },
        stats: {
          habitsToImport: 0,
          completionsToImport: 0,
          categoriesCount: 0,
          tagsCount: 0,
          dateRange: {
            start: new Date().toISOString().split('T')[0],
            end: new Date().toISOString().split('T')[0]
          }
        }
      },
      importMode: 'merge',
      exportData: null,
      setActiveTab: mockSetActiveTab,
      setImportMode: mockSetImportMode,
      setImportPreview: mockSetImportPreview,
      setExportData: mockSetExportData,
      resetImport: mockResetImport,
    }));

    // Mock the ImportTab to capture the onFileSelect handler
    let fileSelectHandler: (file: File) => void = () => {};
    mockImportTab.mockImplementation(({ onFileSelect }) => {
      fileSelectHandler = onFileSelect;
      return (
        <div data-testid="import-tab">
          <input
            type="file"
            data-testid="import-file"
            onChange={(e) => e.target.files?.[0] && onFileSelect(e.target.files[0])}
            accept=".json"
          />
        </div>
      );
    });

    // Mock the ImportPreview to simulate loading state
    mockImportPreview.mockImplementation(({ onImport, isImporting }) => {
      // Create a wrapper function that calls slowImport and then the actual onImport
      const handleImport = async () => {
        await slowImport();
        return onImport();
      };
      
      return (
        <div data-testid="import-preview">
          <button 
            onClick={handleImport}
            disabled={isImporting}
            data-testid="confirm-import"
            aria-disabled={isImporting}
          >
            {isImporting ? "Importing..." : "Confirm Import"}
          </button>
        </div>
      );
    });

    // Render the component
    render(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Simulate file selection
    await act(async () => {
      fileSelectHandler(file);
    });
    
    // Click the import button
    const importButton = screen.getByTestId("confirm-import");
    await userEvent.click(importButton);
    
    // Should show loading state
    expect(importButton).toBeDisabled();
    expect(importButton).toHaveTextContent("Importing...");
    expect(importButton).toHaveAttribute('aria-disabled', 'true');
    
    // The import is handled by the mock's handleImport function
    // which calls both slowImport and the onImport callback
    await waitFor(() => {
      expect(mockOnImport).toHaveBeenCalled();
    });
  });

  it("handles import cancellation", async () => {
    // Set up the initial mock for useImportExport with importPreview
    mockUseImportExport.mockImplementation(() => ({
      activeTab: 'import',
      importPreview: { 
        isValid: true, 
        errors: [],
        warnings: [],
        data: { 
          version: '1.0.0',
          exportDate: new Date().toISOString(),
          metadata: {
            totalHabits: 0,
            totalCompletions: 0,
            dateRange: { 
              start: new Date().toISOString().split('T')[0], 
              end: new Date().toISOString().split('T')[0] 
            }
          },
          habitData: {},
          categories: [],
          tags: [],
          habitMappings: [],
          settings: {}
        },
        stats: {
          habitsToImport: 0,
          completionsToImport: 0,
          categoriesCount: 0,
          tagsCount: 0,
          dateRange: {
            start: new Date().toISOString().split('T')[0],
            end: new Date().toISOString().split('T')[0]
          }
        }
      },
      importMode: 'merge',
      exportData: null,
      setActiveTab: mockSetActiveTab,
      setImportMode: mockSetImportMode,
      setImportPreview: mockSetImportPreview,
      setExportData: mockSetExportData,
      resetImport: mockResetImport,
    }));

    // Mock the ImportPreview component to capture the onCancel handler
    let onCancelHandler: () => void = () => {};
    mockImportPreview.mockImplementation(({ onCancel }) => {
      onCancelHandler = onCancel;
      return (
        <div data-testid="import-preview">
          <button 
            onClick={onCancel} 
            data-testid="cancel-import"
          >
            Cancel
          </button>
        </div>
      );
    });

    // Render the component
    const { rerender } = render(
      <ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />
    );
    
    // The preview should be visible
    expect(screen.getByTestId("import-preview")).toBeInTheDocument();
    
    // Update the mock to simulate the state after resetImport is called
    mockUseImportExport.mockImplementation(() => ({
      activeTab: 'import',
      importPreview: null,
      importMode: 'merge',
      exportData: null,
      setActiveTab: mockSetActiveTab,
      setImportMode: mockSetImportMode,
      setImportPreview: mockSetImportPreview,
      setExportData: mockSetExportData,
      resetImport: mockResetImport,
    }));
    
    // Click the cancel button
    const cancelButton = screen.getByTestId("cancel-import");
    await act(async () => {
      onCancelHandler();
    });
    
    // Re-render to apply the updated mock
    rerender(<ImportExportManager onImport={mockOnImport} onExport={mockOnExport} />);
    
    // Should call resetImport when canceling
    expect(mockResetImport).toHaveBeenCalled();
    
    // The file input should be in the document
    expect(screen.getByTestId("import-file")).toBeInTheDocument();
  });
});
