"use client"

import type React from "react"

import { useState, useEffect } from "react"
import type { HabitData } from "@/lib/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Zap, Upload, Settings, BarChart3, Calendar, CheckSquare, Cpu, Database, Download, Plus } from "lucide-react"

import { useHabitData } from "@/hooks/use-habit-data"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"
import { HabitCompletionInterface } from "@/components/habit-completion-interface"
import { HeatmapCalendar } from "@/components/heatmap-calendar"
import { FileUploadSection } from "@/components/file-upload-section"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import { XPDashboard } from "@/components/xp-dashboard"
import { CategoryManager } from "@/components/category-manager"
import { HabitCategoryAssignment } from "@/components/habit-category-assignment"
import { ImportExportManager } from "@/components/import-export-manager"
import { SettingsPage } from "@/components/settings-page"
import { HabitManagement } from "@/components/habit-management"
import type { HabitCategoryMapping } from "@/lib/types"
import { DailyHabitsSidebar } from "@/components/daily-habits-sidebar"
import { WeeklyNavigation } from "@/components/temporal-grid/weekly-navigation"

export default function CyberHabitTracker() {
  const [activeTab, setActiveTab] = useState("checklist")
  const [isLoaded, setIsLoaded] = useState(false)
  const [terminalText, setTerminalText] = useState("")

  const {
    habitData,
    habitStats,
    isLoading,
    error,
    fileName,
    processFile,
    resetData,
    addCompletion,
    removeCompletion,
    bulkComplete,
    addHabit,
    removeHabit,
    editHabitName,
  } = useHabitData()

  const {
    categories,
    tags,
    habitMappings,
    addCategory,
    updateCategory,
    deleteCategory,
    addTag,
    updateTag,
    deleteTag,
    updateHabitMapping,
    getCategoryById,
    getTagById,
    addHabitMapping,
    removeHabitMapping,
    editHabitMapping,
    loadConfigurations, // Added loadConfigurations function
  } = useCategories()

  const { habitXPStats, categoryXPStats, totalXP, overallLevel, levelUpNotifications, dismissLevelUpNotification } =
    useXPSystem(habitData, habitStats, habitMappings, categories)

  const terminalCommands = [
    "INITIALIZING NEURAL INTERFACE...",
    "CONNECTING TO HABIT MATRIX...",
    "LOADING BEHAVIORAL PATTERNS...",
    "SYSTEM READY - JACK IN TO BEGIN",
  ]

  const handleFileImport = async (data: any, mode: "replace" | "merge" = "merge"): Promise<void> => {
    try {
      console.log(`[v0] Importing data in ${mode} mode`, data)

      if (mode === "replace") {
        // Reset existing data if in replace mode
        resetData()
      }

      // Extract and structure the data for loadConfigurations
      const importData = {
        categories: data.categories || [],
        tags: data.tags || [],
        habitMappings: data.habitMappings || [],
      }

      // Load the configurations
      await loadConfigurations(importData)

      // Process the habit data if it exists
      if (data.habitData) {
        // Clear existing habit data if in replace mode
        if (mode === "replace") {
          const emptyData: HabitData = {}
          // @ts-ignore - We know resetData updates the state
          resetData(emptyData)
        }

        // Add the imported habit data
        for (const [date, habits] of Object.entries(data.habitData as Record<string, string[]>)) {
          await bulkComplete(habits as string[], date)
        }
      }

      console.log("[v0] Data imported successfully")
    } catch (error) {
      console.error("Error importing data:", error)
      throw error
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const fileContent = await file.text()
      const data = JSON.parse(fileContent)
      try {
        await handleFileImport(data, "merge")
      } catch (error) {
        console.error("Failed to import file:", error)
        // Handle the error in the UI if needed
      }
    } catch (error) {
      console.error("Error processing file:", error)
    }
  }

  useEffect(() => {
    setIsLoaded(true)

    // Terminal typing effect
    let commandIndex = 0
    let charIndex = 0

    const typeCommand = () => {
      if (commandIndex < terminalCommands.length) {
        if (charIndex < terminalCommands[commandIndex].length) {
          setTerminalText((prev) => prev + terminalCommands[commandIndex][charIndex])
          charIndex++
          setTimeout(typeCommand, 50)
        } else {
          setTimeout(() => {
            setTerminalText((prev) => prev + "\n> ")
            commandIndex++
            charIndex = 0
            setTimeout(typeCommand, 500)
          }, 1000)
        }
      }
    }

    setTimeout(typeCommand, 1000)
  }, [])

  const hasHabitData = habitStats && habitStats.length > 0

  const handleAddHabit = (habitName: string, configuration: Partial<HabitCategoryMapping>) => {
    addHabit(habitName, configuration)
    addHabitMapping(habitName, configuration)
  }

  const handleRemoveHabit = (habitName: string) => {
    removeHabit(habitName)
    removeHabitMapping(habitName)
  }

  const handleEditHabitName = (oldName: string, newName: string) => {
    editHabitName(oldName, newName)
    editHabitMapping(oldName, newName)
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <Cpu className="h-5 w-5 text-black" />
              </div>
              <div>
                <h1 className="text-xl font-bold futuristic-font neon-text">
                  <span className="chromatic-text">CYBER</span>
                  <span className="text-primary">HABIT</span>
                </h1>
                <p className="text-xs text-muted-foreground terminal-font">Neural Habit Tracking System v2.1</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hasHabitData && (
                <>
                  <Badge variant="secondary" className="terminal-font">
                    <Database className="h-3 w-3 mr-1" />
                    {habitStats.length} habits loaded
                  </Badge>
                  <Badge variant="outline" className="terminal-font">
                    <Zap className="h-3 w-3 mr-1" />
                    {totalXP.toLocaleString()} XP
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    className="cyberpunk-button bg-transparent"
                    onClick={() => {
                      const exportData = {
                        version: "1.0.0",
                        exportDate: new Date().toISOString(),
                        habitData: habitData,
                        categories: categories,
                        tags: tags,
                        habitMappings: habitMappings,
                        metadata: {
                          totalHabits: habitStats.length,
                          totalCompletions: Object.values(habitData).reduce((sum, habits) => sum + habits.length, 0),
                          dateRange: {
                            start: Object.keys(habitData).sort()[0],
                            end: Object.keys(habitData).sort().reverse()[0],
                          },
                        },
                      }

                      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" })
                      const url = URL.createObjectURL(blob)
                      const link = document.createElement("a")
                      link.href = url
                      link.download = `habit-tracker-export-${new Date().toISOString().split("T")[0]}.json`
                      document.body.appendChild(link)
                      link.click()
                      document.body.removeChild(link)
                      URL.revokeObjectURL(url)
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export Data
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {!hasHabitData ? (
          // Welcome Screen
          <div className="space-y-8">
            <div
              className={`text-center space-y-6 transition-all duration-1000 ${isLoaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"}`}
            >
              <h2 className="text-3xl md:text-5xl font-black futuristic-font neon-text">
                Welcome to the <span className="chromatic-text">Neural Grid</span>
              </h2>

              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Upload your habit data to begin tracking behavioral patterns with advanced analytics and XP progression
              </p>

              {/* Terminal Window */}
              <Card className="cyberpunk-card max-w-2xl mx-auto">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-3 h-3 rounded-full bg-destructive"></div>
                    <div className="w-3 h-3 rounded-full bg-accent"></div>
                    <div className="w-3 h-3 rounded-full bg-primary"></div>
                    <span className="text-sm text-muted-foreground ml-2 terminal-font">neural_interface.exe</span>
                  </div>
                  <div className="terminal-font text-sm text-primary min-h-[120px]">
                    <span className="text-accent">root@cyberhabit:~$ </span>
                    <span className="flicker-text">
                      {terminalText}
                      <span className="animate-pulse">█</span>
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <FileUploadSection
              onFileUpload={handleFileUpload}
              isLoading={isLoading}
              error={error}
              fileName={fileName}
              hasData={hasHabitData}
              onReset={resetData}
            />
          </div>
        ) : (
          // Main App Interface
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="cyberpunk-tabs grid w-full grid-cols-6 mb-6">
              <TabsTrigger value="checklist" className="cyberpunk-tab">
                <CheckSquare className="h-4 w-4 mr-2" />
                Neural Interface
              </TabsTrigger>
              <TabsTrigger value="upload" className="cyberpunk-tab">
                <Upload className="h-4 w-4 mr-2" />
                Data Upload
              </TabsTrigger>
              <TabsTrigger value="xp" className="cyberpunk-tab">
                <Zap className="h-4 w-4 mr-2" />
                XP Matrix
              </TabsTrigger>
              <TabsTrigger value="analytics" className="cyberpunk-tab">
                <BarChart3 className="h-4 w-4 mr-2" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="heatmap" className="cyberpunk-tab">
                <Calendar className="h-4 w-4 mr-2" />
                Temporal Grid
              </TabsTrigger>
              <TabsTrigger value="settings" className="cyberpunk-tab">
                <Settings className="h-4 w-4 mr-2" />
                System Config
              </TabsTrigger>
            </TabsList>

            <TabsContent value="checklist" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Habit List */}
                <div className="lg:col-span-2">
                  <HabitCompletionInterface
                    habitStats={habitStats}
                    categories={categories}
                    habitMappings={habitMappings}
                    habitData={habitData}
                    onAddCompletion={addCompletion}
                    onRemoveCompletion={removeCompletion}
                    onBulkComplete={bulkComplete}
                    getCategoryById={getCategoryById}
                    isLoading={isLoading}
                  />
                </div>
                
                {/* Right Column - Daily Neural Tasks and Temporal Visualization */}
                <div className="space-y-6">
                  <DailyHabitsSidebar 
                    habitStats={habitStats} 
                    habitData={habitData} 
                    habitMappings={habitMappings} 
                  />
                  <Card className="cyberpunk-card">
                    <CardHeader>
                      <CardTitle className="futuristic-font text-primary">Temporal Visualization</CardTitle>
                      <CardDescription>Neural pattern analysis grid</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <HeatmapCalendar habitData={habitData} habitStats={habitStats} />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="upload">
              <FileUploadSection
                onFileUpload={handleFileUpload}
                isLoading={isLoading}
                error={error}
                fileName={fileName}
                hasData={hasHabitData}
                onReset={resetData}
              />
            </TabsContent>

            <TabsContent value="xp">
              <XPDashboard
                habitXPStats={habitXPStats}
                categoryXPStats={categoryXPStats}
                totalXP={totalXP}
                overallLevel={overallLevel}
                categories={categories}
                habitMappings={habitMappings}
                getCategoryById={getCategoryById}
              />
            </TabsContent>

            <TabsContent value="analytics">
              <AnalyticsDashboard
                habitData={habitData}
                habitStats={habitStats}
                categories={categories}
                categoryXPStats={categoryXPStats}
                habitXPStats={habitXPStats}
                habitMappings={habitMappings}
                getCategoryById={getCategoryById}
              />
            </TabsContent>

            <TabsContent value="heatmap">
              <div className="space-y-6">
                {/* Original Heatmap Calendar */}
                <Card className="cyberpunk-card">
                  <CardHeader>
                    <CardTitle className="futuristic-font text-primary">Temporal Heat Matrix</CardTitle>
                    <CardDescription>Neural pattern analysis grid - habit completion visualization</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <HeatmapCalendar habitData={habitData} habitStats={habitStats} />

                    {/* Stats below calendar */}
                    <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">{habitStats?.length || 0}</div>
                        <div className="text-sm text-muted-foreground">Total Habits</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">
                          {Object.values(habitData).reduce((sum, habits) => sum + habits.length, 0)}
                        </div>
                        <div className="text-sm text-muted-foreground">Total Completions</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">{Object.keys(habitData).length}</div>
                        <div className="text-sm text-muted-foreground">Active Days</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">
                          {habitStats?.length > 0
                            ? Math.round(
                                (Object.values(habitData).reduce((sum, habits) => sum + habits.length, 0) /
                                  (Object.keys(habitData).length * habitStats.length)) *
                                  100,
                              ) || 0
                            : 0}
                          %
                        </div>
                        <div className="text-sm text-muted-foreground">Completion Rate</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Weekly Temporal Grid Navigation */}
                <Card className="cyberpunk-card">
                  <CardHeader>
                    <CardTitle className="futuristic-font text-primary">Weekly Temporal Grid</CardTitle>
                    <CardDescription>Navigate through weekly habit patterns and schedules</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <WeeklyNavigation
                      habitStats={habitStats}
                      habitData={habitData}
                      habitMappings={habitMappings}
                      onToggleCompletion={addCompletion}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="settings">
              <Tabs defaultValue="categories" className="w-full">
                <TabsList className="cyberpunk-tabs grid w-full grid-cols-5">
                  <TabsTrigger value="categories" className="cyberpunk-tab">
                    Categories
                  </TabsTrigger>
                  <TabsTrigger value="configure" className="cyberpunk-tab">
                    Configure
                  </TabsTrigger>
                  <TabsTrigger value="manage" className="cyberpunk-tab">
                    <Plus className="h-4 w-4 mr-1" />
                    Manage Habits
                  </TabsTrigger>
                  <TabsTrigger value="export" className="cyberpunk-tab">
                    Data Export
                  </TabsTrigger>
                  <TabsTrigger value="system" className="cyberpunk-tab">
                    System
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="categories">
                  <CategoryManager
                    categories={categories}
                    tags={tags}
                    onAddCategory={addCategory}
                    onUpdateCategory={updateCategory}
                    onDeleteCategory={deleteCategory}
                    onAddTag={addTag}
                    onUpdateTag={updateTag}
                    onDeleteTag={deleteTag}
                  />
                </TabsContent>

                <TabsContent value="configure">
                  <HabitCategoryAssignment
                    habits={habitStats}
                    categories={categories}
                    tags={tags}
                    habitMappings={habitMappings}
                    onUpdateMapping={updateHabitMapping}
                    getCategoryById={getCategoryById}
                    getTagById={getTagById}
                  />
                </TabsContent>

                <TabsContent value="manage">
                  <HabitManagement
                    habitStats={habitStats}
                    categories={categories}
                    tags={tags}
                    habitMappings={habitMappings}
                    onAddHabit={handleAddHabit}
                    onRemoveHabit={handleRemoveHabit}
                    onEditHabitName={handleEditHabitName}
                    onUpdateMapping={updateHabitMapping}
                    getCategoryById={getCategoryById}
                    getTagById={getTagById}
                  />
                </TabsContent>

                <TabsContent value="export">
                  <ImportExportManager
                    habitData={habitData}
                    habitStats={habitStats || []}
                    categories={categories}
                    tags={tags}
                    habitMappings={habitMappings}
                    onImportData={handleFileImport}
                  />
                </TabsContent>

                <TabsContent value="system">
                  <SettingsPage activeTab={activeTab} setActiveTab={setActiveTab} />
                </TabsContent>
              </Tabs>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  )
}
