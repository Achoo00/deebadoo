"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { format, parseISO } from "date-fns"
import { Download, Upload, CalendarIcon, AlertTriangle, CheckCircle, Info, Settings } from "lucide-react"
import type { HabitData, HabitStats, Category, Tag, HabitCategoryMapping } from "@/lib/types"

interface ExportData {
  version: string
  exportDate: string
  metadata: {
    totalHabits: number
    totalCompletions: number
    dateRange: {
      start: string
      end: string
    }
  }
  habitData: HabitData
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]
  settings?: Record<string, any>
}

interface ImportPreview {
  isValid: boolean
  errors: string[]
  warnings: string[]
  data?: ExportData
  conflicts?: {
    categories: Category[]
    tags: Tag[]
    habitMappings: HabitCategoryMapping[]
  }
  stats: {
    habitsToImport: number
    completionsToImport: number
    categoriesCount: number
    tagsCount: number
    dateRange: { start: string; end: string }
  }
}

interface ImportExportManagerProps {
  onImport: (data: any, mode: "replace" | "merge") => Promise<void>
  onExport: () => any
}

export function ImportExportManager({
  onImport,
  onExport,
}: ImportExportManagerProps) {
  // These would be used internally by the component
  const [habitData, setHabitData] = useState<HabitData | null>(null);
  const [habitStats, setHabitStats] = useState<HabitStats[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [habitMappings, setHabitMappings] = useState<HabitCategoryMapping[]>([]);
  const [exportDateRange, setExportDateRange] = useState<{ start?: Date; end?: Date }>({})
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null)
  const [importMode, setImportMode] = useState<"replace" | "merge">("merge")
  const [isImporting, setIsImporting] = useState(false)
  const [importProgress, setImportProgress] = useState(0)
  const [showImportDialog, setShowImportDialog] = useState(false)

  const safeHabitStats = habitStats || []
  const safeCategories = categories || []
  const safeTags = tags || []
  const safeHabitMappings = habitMappings || []
  const safeHabitData = habitData || {}

  // Export functionality
  const generateExportData = (dateRange?: { start: Date; end: Date }): ExportData => {
    let filteredHabitData = safeHabitData

    if (dateRange) {
      filteredHabitData = Object.keys(safeHabitData)
        .filter((dateStr) => {
          const date = parseISO(dateStr)
          return date >= dateRange.start && date <= dateRange.end
        })
        .reduce((filtered, dateStr) => {
          filtered[dateStr] = safeHabitData[dateStr]
          return filtered
        }, {} as HabitData)
    }

    const allDates = Object.keys(filteredHabitData).map((dateStr) => parseISO(dateStr))
    const totalCompletions = Object.values(filteredHabitData).reduce((sum, habits) => sum + habits.length, 0)

    return {
      version: "1.0.0",
      exportDate: new Date().toISOString(),
      metadata: {
        totalHabits: safeHabitStats.length, // Using safe version
        totalCompletions,
        dateRange: {
          start:
            allDates.length > 0
              ? new Date(Math.min(...allDates.map((d) => d.getTime()))).toISOString()
              : new Date().toISOString(),
          end:
            allDates.length > 0
              ? new Date(Math.max(...allDates.map((d) => d.getTime()))).toISOString()
              : new Date().toISOString(),
        },
      },
      habitData: filteredHabitData,
      categories: safeCategories,
      tags: safeTags,
      habitMappings: safeHabitMappings,
      settings: {
        exportedAt: new Date().toISOString(),
        userAgent: navigator.userAgent,
      },
    }
  }

  const handleExport = () => {
    const exportData = generateExportData(
      exportDateRange.start && exportDateRange.end
        ? { start: exportDateRange.start, end: exportDateRange.end }
        : undefined,
    )

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `habit-tracker-export-${format(new Date(), "yyyy-MM-dd")}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Import functionality
  const validateImportData = (data: any): ImportPreview => {
    const errors: string[] = []
    const warnings: string[] = []

    // Basic structure validation
    if (!data || typeof data !== "object") {
      errors.push("Invalid JSON format")
      return { isValid: false, errors, warnings, stats: {} as any }
    }

    if (!data.version) {
      warnings.push("No version information found - assuming legacy format")
    }

    if (!data.habitData || typeof data.habitData !== "object") {
      errors.push("Missing or invalid habit data")
    }

    // Validate habit data structure
    if (data.habitData) {
      for (const [dateStr, habits] of Object.entries(data.habitData)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          errors.push(`Invalid date format: ${dateStr}`)
        }
        if (!Array.isArray(habits)) {
          errors.push(`Invalid habits array for date: ${dateStr}`)
        }
      }
    }

    // Calculate stats
    const allDates = Object.keys(data.habitData || {}).map((dateStr) => parseISO(dateStr))
    const totalCompletions = Object.values(data.habitData || {}).reduce(
      (sum: number, habits: any) => sum + (Array.isArray(habits) ? habits.length : 0),
      0,
    )
    const uniqueHabits = new Set(
      Object.values(data.habitData || {})
        .flat()
        .filter((habit): habit is string => typeof habit === "string"),
    )

    const stats = {
      habitsToImport: uniqueHabits.size,
      completionsToImport: totalCompletions,
      categoriesCount: Array.isArray(data.categories) ? data.categories.length : 0,
      tagsCount: Array.isArray(data.tags) ? data.tags.length : 0,
      dateRange: {
        start: allDates.length > 0 ? format(new Date(Math.min(...allDates.map((d) => d.getTime()))), "yyyy-MM-dd") : "",
        end: allDates.length > 0 ? format(new Date(Math.max(...allDates.map((d) => d.getTime()))), "yyyy-MM-dd") : "",
      },
    }

    // Check for conflicts
    const conflicts = {
      categories: Array.isArray(data.categories)
        ? data.categories.filter((cat: Category) => safeCategories.some((existing) => existing.id === cat.id))
        : [],
      tags: Array.isArray(data.tags)
        ? data.tags.filter((tag: Tag) => safeTags.some((existing) => existing.id === tag.id))
        : [],
      habitMappings: Array.isArray(data.habitMappings)
        ? data.habitMappings.filter((mapping: HabitCategoryMapping) =>
            safeHabitMappings.some((existing) => existing.habitName === mapping.habitName),
          )
        : [],
    }

    if (conflicts.categories.length > 0) {
      warnings.push(`${conflicts.categories.length} categories will be updated`)
    }
    if (conflicts.tags.length > 0) {
      warnings.push(`${conflicts.tags.length} tags will be updated`)
    }
    if (conflicts.habitMappings.length > 0) {
      warnings.push(`${conflicts.habitMappings.length} habit configurations will be updated`)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      data: errors.length === 0 ? (data as ExportData) : undefined,
      conflicts,
      stats,
    }
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setImportFile(file)

    try {
      const text = await file.text()
      const data = JSON.parse(text)
      const preview = validateImportData(data)
      setImportPreview(preview)
    } catch (error) {
      setImportPreview({
        isValid: false,
        errors: ["Failed to parse JSON file"],
        warnings: [],
        stats: {} as any,
      })
    }
  }

  const handleImport = async () => {
    if (!importPreview?.data) return

    setIsImporting(true)
    setImportProgress(0)

    try {
      // Simulate progress for better UX
      const progressSteps = [20, 40, 60, 80, 100]
      for (let i = 0; i < progressSteps.length; i++) {
        setImportProgress(progressSteps[i])
        await new Promise((resolve) => setTimeout(resolve, 200))
      }

      await onImport(importPreview.data, importMode)
      setShowImportDialog(false)
      setImportFile(null)
      setImportPreview(null)
    } catch (error) {
      console.error("Import failed:", error)
    } finally {
      setIsImporting(false)
      setImportProgress(0)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Data Management
          </CardTitle>
          <CardDescription>Export your data for backup or import from another device</CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="export" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="export">Export Data</TabsTrigger>
          <TabsTrigger value="import">Import Data</TabsTrigger>
        </TabsList>

        <TabsContent value="export" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Export Habit Data
              </CardTitle>
              <CardDescription>Download your habit data, categories, and settings as a JSON file</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Date Range Selection */}
              <div className="space-y-2">
                <Label>Export Date Range (Optional)</Label>
                <div className="flex gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="justify-start bg-transparent">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {exportDateRange.start ? format(exportDateRange.start, "MMM d, yyyy") : "Start Date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={exportDateRange.start}
                        onSelect={(date) => setExportDateRange((prev) => ({ ...prev, start: date }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>

                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="justify-start bg-transparent">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {exportDateRange.end ? format(exportDateRange.end, "MMM d, yyyy") : "End Date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={exportDateRange.end}
                        onSelect={(date) => setExportDateRange((prev) => ({ ...prev, end: date }))}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>

                  <Button
                    variant="outline"
                    onClick={() => setExportDateRange({})}
                    disabled={!exportDateRange.start && !exportDateRange.end}
                  >
                    Clear
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Leave empty to export all data. Select a range to export only specific dates.
                </p>
              </div>

              {/* Export Preview */}
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Export Preview</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Habits</p>
                    <p className="font-medium">{safeHabitStats.length}</p> {/* Using safe version */}
                  </div>
                  <div>
                    <p className="text-muted-foreground">Categories</p>
                    <p className="font-medium">{safeCategories.length}</p> {/* Using safe version */}
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tags</p>
                    <p className="font-medium">{safeTags.length}</p> {/* Using safe version */}
                  </div>
                  <div>
                    <p className="text-muted-foreground">Completions</p>
                    <p className="font-medium">
                      {Object.values(safeHabitData).reduce((sum, habits) => sum + habits.length, 0)}{" "}
                      {/* Using safe version */}
                    </p>
                  </div>
                </div>
              </div>

              <Button onClick={handleExport} className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Export Data
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Import Habit Data
              </CardTitle>
              <CardDescription>Upload a previously exported JSON file to restore your data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* File Upload */}
              <div className="space-y-2">
                <Label htmlFor="import-file">Select JSON File</Label>
                <Input
                  id="import-file"
                  type="file"
                  accept=".json"
                  onChange={handleFileSelect}
                  className="cursor-pointer"
                />
              </div>

              {/* Import Preview */}
              {importPreview && (
                <div className="space-y-4">
                  {/* Validation Results */}
                  {importPreview.errors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertTitle>Import Errors</AlertTitle>
                      <AlertDescription>
                        <ul className="list-disc list-inside space-y-1">
                          {importPreview.errors.map((error, index) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {importPreview.warnings.length > 0 && (
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertTitle>Import Warnings</AlertTitle>
                      <AlertDescription>
                        <ul className="list-disc list-inside space-y-1">
                          {importPreview.warnings.map((warning, index) => (
                            <li key={index}>{warning}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {importPreview.isValid && (
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertTitle>Import Ready</AlertTitle>
                      <AlertDescription>File validation successful. Ready to import.</AlertDescription>
                    </Alert>
                  )}

                  {/* Import Stats */}
                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Import Summary</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Habits</p>
                        <p className="font-medium">{importPreview.stats.habitsToImport}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Completions</p>
                        <p className="font-medium">{importPreview.stats.completionsToImport}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Categories</p>
                        <p className="font-medium">{importPreview.stats.categoriesCount}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Tags</p>
                        <p className="font-medium">{importPreview.stats.tagsCount}</p>
                      </div>
                    </div>
                    {importPreview.stats.dateRange.start && (
                      <p className="text-sm text-muted-foreground mt-2">
                        Date range: {importPreview.stats.dateRange.start} to {importPreview.stats.dateRange.end}
                      </p>
                    )}
                  </div>

                  {/* Import Mode Selection */}
                  {importPreview.isValid && (
                    <div className="space-y-2">
                      <Label>Import Mode</Label>
                      <RadioGroup
                        value={importMode}
                        onValueChange={(value: "replace" | "merge") => setImportMode(value)}
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="merge" id="merge" />
                          <Label htmlFor="merge">Merge with existing data</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="replace" id="replace" />
                          <Label htmlFor="replace">Replace all existing data</Label>
                        </div>
                      </RadioGroup>
                      <p className="text-sm text-muted-foreground">
                        {importMode === "merge"
                          ? "New data will be added to existing data. Conflicts will be resolved by updating existing items."
                          : "All existing data will be permanently deleted and replaced with imported data."}
                      </p>
                    </div>
                  )}

                  {/* Import Button */}
                  {importPreview.isValid && (
                    <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
                      <DialogTrigger asChild>
                        <Button className="w-full">
                          <Upload className="mr-2 h-4 w-4" />
                          Import Data
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Confirm Import</DialogTitle>
                          <DialogDescription>
                            {importMode === "replace"
                              ? "This will permanently delete all existing data and replace it with the imported data. This action cannot be undone."
                              : "This will merge the imported data with your existing data. Existing items with the same names will be updated."}
                          </DialogDescription>
                        </DialogHeader>

                        {isImporting && (
                          <div className="space-y-2">
                            <p className="text-sm">Importing data...</p>
                            <Progress value={importProgress} />
                          </div>
                        )}

                        <DialogFooter>
                          <Button variant="outline" onClick={() => setShowImportDialog(false)} disabled={isImporting}>
                            Cancel
                          </Button>
                          <Button onClick={handleImport} disabled={isImporting}>
                            {isImporting ? "Importing..." : `${importMode === "replace" ? "Replace" : "Merge"} Data`}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
