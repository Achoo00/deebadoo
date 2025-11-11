import { HabitData, Category, Tag, HabitCategoryMapping } from "@/lib/types";

/**
 * Represents the data structure for importing/exporting habit data
 */
export interface ImportExportData {
  /** Version of the export format */
  version: string;
  /** ISO timestamp of when the export was created */
  exportDate: string;
  /** Metadata about the exported data */
  metadata: {
    /** Total number of habits in the export */
    totalHabits: number;
    /** Total number of habit completions in the export */
    totalCompletions: number;
    /** Date range of the exported data */
    dateRange: {
      start: string;
      end: string;
    };
  };
  /** The actual habit data */
  habitData: HabitData;
  /** List of categories */
  categories: Category[];
  /** List of tags */
  tags: Tag[];
  /** Mappings between habits and categories */
  habitMappings: HabitCategoryMapping[];
  /** Application settings (optional) */
  settings?: Record<string, any>;
  /** Legacy habits data (for backward compatibility) */
  habits?: any[];
}

/**
 * Preview of the import data with validation results
 */
export interface ImportPreview {
  /** Whether the import data is valid */
  isValid: boolean;
  /** List of validation errors */
  errors: string[];
  /** List of non-critical warnings */
  warnings: string[];
  /** The parsed import data (only if valid) */
  data?: ImportExportData;
  /** Data that would conflict with existing data (for merge operations) */
  conflicts?: {
    categories: Category[];
    tags: Tag[];
    habitMappings: HabitCategoryMapping[];
  };
  /** Statistics about the data to be imported */
  stats: {
    /** Number of habits to be imported */
    habitsToImport: number;
    /** Number of habit completions to be imported */
    completionsToImport: number;
    /** Number of categories in the import */
    categoriesCount: number;
    /** Number of tags in the import */
    tagsCount: number;
    /** Date range of the import data */
    dateRange: { start: string; end: string };
  };
}

/**
 * Props for the ImportExportManager component
 */
export interface ImportExportManagerProps {
  /** Callback when import is initiated */
  onImport: (data: ImportExportData, mode: ImportMode) => Promise<void>;
  /** Callback to get data for export */
  onExport: () => ImportExportData | Promise<ImportExportData>;
  /** Optional class name for the root element */
  className?: string;
}

/**
 * Available import modes
 */
export type ImportMode = 'replace' | 'merge';

/**
 * State of the export operation
 */
export interface ExportState {
  /** Whether an export is in progress */
  isExporting: boolean;
  /** Error message if export failed */
  error: string | null;
  /** Temporary URL for download (if export succeeded) */
  downloadUrl: string | null;
  /** Export progress (0-100) */
  progress: number;
}

/**
 * State of the import operation
 */
export interface ImportState {
  /** Whether an import is in progress */
  isImporting: boolean;
  /** Error message if import failed */
  error: string | null;
  /** Preview of the import data */
  preview: ImportPreview | null;
  /** Import progress (0-100) */
  progress: number;
}

/**
 * Hook return type for useExport
 */
export interface UseExportReturn extends Omit<ExportState, 'downloadUrl'> {
  /** Function to initiate export */
  exportData: (data: ImportExportData, fileName?: string) => Promise<boolean>;
  /** Reset the export state */
  reset: () => void;
}

/**
 * Hook return type for useImport
 */
export interface UseImportReturn extends Omit<ImportState, 'preview'> {
  /** Current import preview (if any) */
  preview: ImportPreview | null;
  /** Validate an import file */
  validateFile: (file: File) => Promise<ImportPreview>;
  /** Execute the import operation */
  executeImport: (data: ImportExportData, mode?: ImportMode) => Promise<ImportExportData>;
  /** Reset the import state */
  reset: () => void;
}
