"use client"

import type React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText, Loader2 } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { useState, useEffect } from "react"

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
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStep, setUploadStep] = useState("")

  useEffect(() => {
    if (!isLoading) {
      setUploadProgress(0)
      setUploadStep("")
      return
    }
    // Simulate staged progress for visual feedback
    const steps = [
      { pct: 15, label: "Reading file..." },
      { pct: 35, label: "Parsing habit data..." },
      { pct: 60, label: "Calculating statistics..." },
      { pct: 80, label: "Applying configurations..." },
      { pct: 95, label: "Finalizing..." },
    ]
    let i = 0
    setUploadProgress(5)
    setUploadStep("Starting upload...")
    const timer = setInterval(() => {
      if (i < steps.length) {
        setUploadProgress(steps[i].pct)
        setUploadStep(steps[i].label)
        i++
      } else {
        clearInterval(timer)
      }
    }, 400)
    return () => clearInterval(timer)
  }, [isLoading])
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
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>{uploadStep}</span>
            </div>
            <Progress value={uploadProgress} className="h-2" />
            <p className="text-xs text-muted-foreground">{uploadProgress}% complete</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
