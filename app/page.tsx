"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Upload, FileText, TrendingUp } from "lucide-react"
import { HabitStatsTable } from "@/components/habit-stats-table"
import { calculateHabitStats } from "@/lib/habit-analytics"
import type { HabitData, HabitStats } from "@/lib/types"

export default function HabitTracker() {
  const [habitStats, setHabitStats] = useState<HabitStats[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsLoading(true)
    setError(null)
    setFileName(file.name)

    try {
      const text = await file.text()
      const data = JSON.parse(text)

      // Validate the JSON structure
      if (!data.habitData || typeof data.habitData !== "object") {
        throw new Error('Invalid JSON structure. Expected "habitData" object.')
      }

      const habitData: HabitData = data.habitData

      // Validate date format and habit arrays
      for (const [date, habits] of Object.entries(habitData)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          throw new Error(`Invalid date format: ${date}. Expected YYYY-MM-DD.`)
        }
        if (!Array.isArray(habits)) {
          throw new Error(`Invalid habits data for ${date}. Expected array of strings.`)
        }
      }

      // Calculate statistics
      const stats = calculateHabitStats(habitData)
      setHabitStats(stats)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process file")
      setHabitStats([])
    } finally {
      setIsLoading(false)
    }
  }

  const resetData = () => {
    setHabitStats([])
    setError(null)
    setFileName(null)
    // Reset file input
    const fileInput = document.getElementById("file-upload") as HTMLInputElement
    if (fileInput) fileInput.value = ""
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <TrendingUp className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold tracking-tight">Habit Analytics</h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload your habit tracking JSON file to analyze completion patterns, frequencies, and trends across all your
            habits.
          </p>
        </div>

        {/* File Upload Section */}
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
                onChange={handleFileUpload}
                disabled={isLoading}
                className="flex-1"
              />
              {fileName && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  {fileName}
                </div>
              )}
              {habitStats.length > 0 && (
                <Button variant="outline" onClick={resetData}>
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

        {/* Results Section */}
        {habitStats.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Habit Statistics</CardTitle>
              <CardDescription>
                Comprehensive analytics for {habitStats.length} unique habits from your tracking data.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <HabitStatsTable stats={habitStats} />
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        {habitStats.length === 0 && !error && (
          <Card>
            <CardHeader>
              <CardTitle>How to Use</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-2">Expected JSON Format</h3>
                  <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                    {`{
  "habitData": {
    "2025-01-15": ["Workout", "Read", "Meditate"],
    "2025-01-14": ["Workout", "Skincare"],
    "2025-01-13": ["Read", "Meditate", "Piano"]
  }
}`}
                  </pre>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Statistics Calculated</h3>
                  <ul className="space-y-2 text-sm">
                    <li>
                      <strong>Total Completions:</strong> Count across entire dataset
                    </li>
                    <li>
                      <strong>Weekly Frequency:</strong> Average completions per week
                    </li>
                    <li>
                      <strong>Days Since Last:</strong> Days since most recent completion
                    </li>
                    <li>
                      <strong>This Month:</strong> Completions in current calendar month
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
