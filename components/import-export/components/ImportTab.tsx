import { useCallback } from 'react';
import { useImport } from "@/components/import-export/hooks/useImport";
import { ImportMode } from "@/components/import-export/types";
import { ImportModeSelector } from "@/components/import-export/components/ImportModeSelector";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ImportTabProps {
  onFileSelect: (file: File) => void;
  isImporting?: boolean;
}

export default function ImportTab({ onFileSelect, isImporting = false }: ImportTabProps) {
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelect(file);
    }
    // Reset the input value to allow selecting the same file again
    event.target.value = '';
  }, [onFileSelect]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Import Habit Data
        </CardTitle>
        <CardDescription>
          Upload a previously exported JSON file to restore your data
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="import-file">
            {isImporting ? 'Processing...' : 'Select JSON File'}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="import-file"
              type="file"
              accept=".json"
              onChange={handleChange}
              className="cursor-pointer"
              disabled={isImporting}
            />
            {isImporting && <Loader2 className="h-4 w-4 animate-spin" />}
          </div>
          <p className="text-xs text-muted-foreground">
            Select a JSON file previously exported from this application
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
