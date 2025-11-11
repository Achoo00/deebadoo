import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, Download } from "lucide-react"
import ImportExportManager from "@/components/import-export/components/ImportExportManager"
import { Button } from "@/components/ui/button"
import type { ImportExportTabProps } from "./types"

export function ImportExportTab({
  onImport,
  onExport,
  onReset,
}: ImportExportTabProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            <span>Import / Export</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ImportExportManager
            onImport={onImport}
            onExport={onExport}
          />
        </CardContent>
      </Card>

      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium">Reset All Data</h3>
              <p className="text-sm text-muted-foreground">
                This will remove all your habits, completions, and settings. This action cannot be undone.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={onReset}
              className="mt-2"
            >
              Reset All Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
