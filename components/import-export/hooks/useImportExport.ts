import { useState } from 'react';
import { ImportExportData, ImportMode, ImportPreview } from '../types';

export function useImportExport() {
  // Active tab state
  const [activeTab, setActiveTab] = useState<'import' | 'export'>('export');
  
  // Import state
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  
  // Export state
  const [exportData, setExportData] = useState<ImportExportData | null>(null);
  
  // Handle tab change
  const handleTabChange = (tab: string) => {
    if (tab === 'import' || tab === 'export') {
      setActiveTab(tab);
    }
  };

  // Handle import mode change
  const handleImportModeChange = (mode: ImportMode) => {
    setImportMode(mode);
  };

  // Handle import preview
  const handleImportPreview = (preview: ImportPreview) => {
    setImportPreview(preview);
  };

  // Reset import state
  const resetImport = () => {
    setImportPreview(null);
    setImportMode('merge');
  };

  // Handle export data
  const handleExportData = (data: ImportExportData) => {
    setExportData(data);
  };

  return {
    // State
    activeTab,
    importPreview,
    importMode,
    exportData,
    
    // Actions
    setActiveTab: handleTabChange,
    setImportMode: handleImportModeChange,
    setImportPreview: handleImportPreview,
    setExportData: handleExportData,
    resetImport,
  };
}
