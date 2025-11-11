"use client";

import { useCallback, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings, Download, Upload } from "lucide-react";
import { ImportExportData, ImportMode } from "@/components/import-export/types";
import { useImportExport } from "@/components/import-export/hooks/useImportExport";
import { useImport } from "@/components/import-export/hooks/useImport";
import { useExport } from "@/components/import-export/hooks/useExport";
import ExportTab from "@/components/import-export/components/ExportTab";
import ImportTab from "@/components/import-export/components/ImportTab";
import { ImportPreview } from "@/components/import-export/components/ImportPreview";

interface ImportExportManagerProps {
  /** Callback when import is initiated */
  onImport: (data: ImportExportData, mode: ImportMode) => Promise<void>;
  /** Callback to get data for export (can be async) */
  onExport: () => ImportExportData | Promise<ImportExportData>;
  /** Optional class name for the root element */
  className?: string;
}

interface ImportState {
  isImporting: boolean;
  error: string | null;
}

export default function ImportExportManager({ onImport, onExport, className = '' }: ImportExportManagerProps) {
  const [importState, setImportState] = useState<ImportState>({
    isImporting: false,
    error: null,
  });

  const {
    activeTab,
    importPreview,
    importMode,
    setActiveTab,
    setImportMode,
    setImportPreview,
    resetImport,
  } = useImportExport();

  const { validateFile, executeImport, isImporting, progress: importProgress } = useImport();
  const { exportData, isExporting, progress: exportProgress } = useExport();

  // Handle file selection for import
  const handleFileSelect = useCallback(async (file: File) => {
    try {
      const preview = await validateFile(file);
      setImportPreview(preview);
    } catch (error) {
      console.error('Error validating import file:', error);
    }
  }, [validateFile, setImportPreview]);

  // Handle import confirmation
  const handleImport = useCallback(async () => {
    if (!importPreview?.isValid || !importPreview.data) return;
    
    try {
      // Set loading state
      setImportState(prev => ({ ...prev, isImporting: true, error: null }));
      
      // Execute the import process
      console.log('Starting import with mode:', importMode);
      await executeImport(importPreview.data, importMode);
      
      // Update parent component with imported data
      console.log('Import executed, updating parent component');
      await onImport(importPreview.data, importMode);
      
      // Reset the import state
      console.log('Import completed successfully');
      resetImport();
      
    } catch (error) {
      console.error('Error during import:', error);
      setImportState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to import data',
      }));
    } finally {
      setImportState(prev => ({ ...prev, isImporting: false }));
    }
  }, [importPreview, importMode, executeImport, onImport, resetImport]);

  // Handle export
  const handleExport = useCallback(async () => {
    try {
      const data = await onExport();
      await exportData(data, 'habits-export');
    } catch (error) {
      console.error('Error during export:', error);
    }
  }, [onExport, exportData]);

  return (
    <div className={`space-y-6 ${className}`}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Data Management
          </CardTitle>
          <CardDescription>
            {activeTab === 'export' 
              ? 'Export your data for backup or use on another device' 
              : 'Import data from a previous export'}
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs 
        value={activeTab} 
        onValueChange={setActiveTab} 
        className="w-full"
        defaultValue="export"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="export" disabled={isExporting}>
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? 'Exporting...' : 'Export Data'}
          </TabsTrigger>
          <TabsTrigger value="import" disabled={isImporting}>
            <Upload className="h-4 w-4 mr-2" />
            {isImporting ? 'Importing...' : 'Import Data'}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="export" className="space-y-6">
          <ExportTab onExport={handleExport} isExporting={isExporting} progress={exportProgress} />
        </TabsContent>

        <TabsContent value="import" className="space-y-6">
          {importPreview ? (
            <ImportPreview
              preview={importPreview}
              onImport={handleImport}
              onCancel={resetImport}
              isImporting={isImporting}
              importMode={importMode}
              onImportModeChange={setImportMode}
            />
          ) : (
            <ImportTab onFileSelect={handleFileSelect} isImporting={isImporting} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
