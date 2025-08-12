"use client"

import type React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText } from "lucide-react"

interface FileUploadSectionProps {
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void
  isLoading: boolean
  error: string | null
  fileName: string | null
  hasData: boolean
  onReset: () => void
}

export function FileUploadSection({
  onFileUpload,
  isLoading,
  error,
  fileName,
  hasData,
  onReset,
}: FileUploadSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Upload Habit Data
        </CardTitle>
        <CardDescription>
          Select a JSON file with your habit tracking data. Expected format:
          <code className="ml-1 px-1 py-0.5 bg-muted rounded text-sm">
            {'{ "habitData": { "2025-01-01": ["Habit1", "Habit2"] } }'}
          </code>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Input
            id="file-upload"
            type="file"
            accept=".json"
            onChange={onFileUpload}
            disabled={isLoading}
            className="flex-1"
          />
          {fileName && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              {fileName}
            </div>
          )}
          {hasData && (
            <Button variant="outline" onClick={onReset}>
              Clear Data
            </Button>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="text-center py-4">
            <div className="inline-flex items-center gap-2 text-muted-foreground">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Processing your habit data...
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
