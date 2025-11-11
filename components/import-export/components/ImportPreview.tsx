import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, AlertTriangle, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { ImportPreview as ImportPreviewType, ImportMode } from "../types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface ImportPreviewProps {
  preview: ImportPreviewType;
  onImport: () => void;
  onCancel: () => void;
  isImporting: boolean;
  importMode: ImportMode;
  onImportModeChange: (mode: ImportMode) => void;
}

export function ImportPreview({
  preview,
  onImport,
  onCancel,
  isImporting,
  importMode,
  onImportModeChange,
}: ImportPreviewProps) {
  if (!preview) return null;

  const { isValid, errors, warnings, stats, data } = preview;
  const hasConflicts = Boolean(preview.conflicts);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-green-600" />
          Import Preview
        </CardTitle>
        <CardDescription>
          Review the import details before proceeding
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {!isValid ? (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertTitle>Invalid Import File</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-5 space-y-1">
                {errors.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <h4 className="font-medium">Habits</h4>
                  <p className="text-2xl font-bold">{stats.habitsToImport}</p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Completions</h4>
                  <p className="text-2xl font-bold">{stats.completionsToImport}</p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Categories</h4>
                  <p className="text-2xl font-bold">{stats.categoriesCount}</p>
                </div>
                <div className="space-y-1">
                  <h4 className="font-medium">Tags</h4>
                  <p className="text-2xl font-bold">{stats.tagsCount}</p>
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="font-medium">Date Range</h4>
                <p className="text-sm text-muted-foreground">
                  {new Date(stats.dateRange.start).toLocaleDateString()} - {new Date(stats.dateRange.end).toLocaleDateString()}
                </p>
              </div>

              {warnings.length > 0 && (
                <Alert variant="default" className="bg-amber-50 border-amber-200 text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Heads up!</AlertTitle>
                  <AlertDescription>
                    <ul className="list-disc pl-5 space-y-1">
                      {warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {hasConflicts && (
                <div className="space-y-4">
                  <h4 className="font-medium">Import Mode</h4>
                  <RadioGroup 
                    value={importMode} 
                    onValueChange={(value) => onImportModeChange(value as ImportMode)}
                    className="grid gap-2"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="merge" id="merge" />
                      <Label htmlFor="merge" className="flex-1">
                        <div className="font-medium">Merge with existing data</div>
                        <p className="text-sm text-muted-foreground">
                          Keep existing data and add new items. Duplicates will be skipped.
                        </p>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="replace" id="replace" />
                      <Label htmlFor="replace" className="flex-1">
                        <div className="font-medium">Replace all data</div>
                        <p className="text-sm text-muted-foreground">
                          Remove all existing data and replace with imported data.
                        </p>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={onCancel}
                disabled={isImporting}
                data-testid="cancel-import"
              >
                Cancel
              </Button>
              <Button 
                onClick={onImport}
                disabled={!isValid || isImporting}
                className={cn("min-w-[120px]", isImporting && "opacity-50")}
              >
                {isImporting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Importing...
                  </>
                ) : (
                  'Confirm Import'
                )}
              </Button>
            </div>

            {isImporting && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Importing data...</span>
                  <span>{Math.round(0)}%</span>
                </div>
                <Progress value={0} className="h-2" />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
