import { useState, useCallback } from 'react';
import { ImportExportData } from '../types';

export interface ExportState {
  isExporting: boolean;
  error: string | null;
  downloadUrl: string | null;
  progress: number;
}

export function useExport() {
  const [state, setState] = useState<ExportState>({
    isExporting: false,
    error: null,
    downloadUrl: null,
    progress: 0,
  });

  const exportData = useCallback(async (data: ImportExportData, fileName: string = 'habits-export') => {
    setState(prev => ({
      ...prev,
      isExporting: true,
      progress: 0,
      error: null,
    }));

    try {
      // Simulate progress (in a real app, this might be processing large data)
      setState(prev => ({ ...prev, progress: 30 }));
      
      // Add export metadata
      const exportData = {
        ...data,
        exportDate: new Date().toISOString(),
        version: '1.0.0',
      };

      // Create a blob and URL for download
      const json = JSON.stringify(exportData, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      setState(prev => ({
        ...prev,
        progress: 100,
        downloadUrl: url,
      }));

      // Trigger download
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Clean up after a short delay
      setTimeout(() => {
        URL.revokeObjectURL(url);
        setState(prev => ({
          ...prev,
          downloadUrl: null,
          isExporting: false,
        }));
      }, 100);

      return true;
    } catch (error) {
      console.error('Export failed:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to export data',
        isExporting: false,
      }));
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setState({
      isExporting: false,
      error: null,
      downloadUrl: null,
      progress: 0,
    });
  }, []);

  return {
    ...state,
    exportData,
    reset,
  };
}
