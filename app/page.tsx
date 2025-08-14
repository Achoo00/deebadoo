"use client"

import type React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileUploadSection } from "@/components/file-upload-section"
import { AppHeader } from "@/components/app-header"
import { InstructionsSection } from "@/components/instructions-section"
import { CategoryManager } from "@/components/category-manager"
import { HabitCategoryAssignment } from "@/components/habit-category-assignment"
import { XPDashboard } from "@/components/xp-dashboard"
import { HabitDashboard } from "@/components/habit-dashboard"
import { LazyAnalytics } from "@/components/lazy-analytics"
import { LevelUpNotification } from "@/components/level-up-notification"
import { OnboardingTutorial, useOnboarding } from "@/components/onboarding-tutorial"
import { FeedbackWidget } from "@/components/feedback-widget"
import { ErrorBoundary } from "@/components/error-boundary"
import { ThemeToggle } from "@/components/theme-toggle"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { SettingsPage } from "@/components/settings-page"
import { HabitCompletionInterface } from "@/components/habit-completion-interface"
import { HeatmapCalendar } from "@/components/heatmap-calendar"
import { ImportExportManager } from "@/components/import-export-manager"
import { XPExplanation } from "@/components/xp-explanation"
import { TooltipHelp, TOOLTIP_CONTENT } from "@/components/tooltip-help"
import { Download } from "lucide-react"
import { useHabitData } from "@/hooks/use-habit-data"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"
import { useHabitTrackerShortcuts } from "@/hooks/use-keyboard-shortcuts"
import { HelpCircle, Menu, Settings } from "lucide-react"
import { useState } from "react"
import { useTheme } from "next-themes"

function HabitTrackerContent() {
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
  } = useCategories()

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("dashboard")
  const [selectedHabitForHeatmap, setSelectedHabitForHeatmap] = useState<string>()
  const { setTheme } = useTheme()

  const hasHabitData = habitStats && habitStats.length > 0

  const { habitXPStats, categoryXPStats, totalXP, overallLevel, levelUpNotifications, dismissLevelUpNotification } =
    useXPSystem(
      hasHabitData ? habitData : null, // Pass actual habitData or null
      hasHabitData ? habitStats : [], // Pass actual habitStats or empty array
      habitMappings,
      categories,
    )

  useHabitTrackerShortcuts(activeTab, setActiveTab, () => setTheme((theme) => (theme === "dark" ? "light" : "dark")))

  // Added onboarding tutorial integration
  const { showTutorial, closeTutorial, openTutorial } = useOnboarding()

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    await processFile(file)
  }

  const handleReset = () => {
    resetData()
    // Reset file input
    const fileInput = document.getElementById("file-upload") as HTMLInputElement
    if (fileInput) fileInput.value = ""
  }

  // Added feedback tracking
  const handleFeedbackSubmit = (feedback: { type: string; message: string; rating?: number }) => {
    console.log("Feedback submitted:", feedback)
    // In a real app, this would send to an analytics service
  }

  const handleExportData = async (data: any, mode: "replace" | "merge") => {
    // This would be handled by the ImportExportManager component
    console.log("Export data:", data, mode)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" text="Processing your habit data..." />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-4 md:px-6 md:py-8 max-w-7xl">
        <header className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle mobile menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <AppHeader />
          </div>

          <div className="flex items-center space-x-2">
            {hasHabitData && (
              <TooltipHelp content="Export your habit data for backup or sharing">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab("settings")}
                  className="hidden sm:flex bg-transparent"
                  aria-label="Export data"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </TooltipHelp>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={openTutorial}
              className="hidden sm:flex bg-transparent"
              aria-label="Open help tutorial"
            >
              <HelpCircle className="h-4 w-4 mr-2" />
              Help
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={openTutorial}
              className="sm:hidden bg-transparent"
              aria-label="Open help tutorial"
            >
              <HelpCircle className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <main>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="relative">
              <TabsList className="grid w-full grid-cols-4 md:grid-cols-10 mb-6">
                <TabsTrigger value="dashboard" className="text-xs md:text-sm">
                  Dashboard
                </TabsTrigger>
                <TabsTrigger value="complete" className="text-xs md:text-sm">
                  Complete
                </TabsTrigger>
                <TabsTrigger value="heatmap" className="text-xs md:text-sm">
                  Heatmap
                </TabsTrigger>
                <TabsTrigger value="upload" className="text-xs md:text-sm">
                  Upload
                </TabsTrigger>
                <TabsTrigger value="categories" className="text-xs md:text-sm">
                  Categories
                </TabsTrigger>
                <TabsTrigger value="configure" className="text-xs md:text-sm md:block hidden">
                  Configure
                </TabsTrigger>
                <TabsTrigger value="xp" className="text-xs md:text-sm">
                  XP
                </TabsTrigger>
                <TabsTrigger value="analytics" className="text-xs md:text-sm">
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="guide" className="text-xs md:text-sm">
                  Guide
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-xs md:text-sm">
                  <Settings className="h-4 w-4 md:mr-2" />
                  <span className="hidden md:inline">Settings</span>
                </TabsTrigger>
              </TabsList>

              <div className="md:hidden mb-4">
                <select
                  className="w-full p-2 border rounded-md bg-background"
                  value={activeTab}
                  onChange={(e) => setActiveTab(e.target.value)}
                  aria-label="Select tab on mobile"
                >
                  <option value="dashboard">Dashboard</option>
                  <option value="complete">Complete Habits</option>
                  <option value="heatmap">Heatmap Calendar</option>
                  <option value="upload">Upload Data</option>
                  <option value="categories">Categories</option>
                  <option value="configure">Configure Habits</option>
                  <option value="xp">XP System</option>
                  <option value="analytics">Analytics</option>
                  <option value="guide">XP Guide</option>
                  <option value="settings">Settings</option>
                </select>
              </div>
            </div>

            <TabsContent value="dashboard" className="space-y-4 md:space-y-6">
              {hasHabitData ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">Habit Dashboard</h2>
                    <TooltipHelp content={TOOLTIP_CONTENT.COMPLETION_RATE} />
                  </div>
                  <HabitDashboard
                    habitStats={habitStats}
                    categories={categories}
                    tags={tags}
                    habitMappings={habitMappings}
                    categoryXPStats={categoryXPStats}
                    habitXPStats={habitXPStats}
                    getCategoryById={getCategoryById}
                    getTagById={getTagById}
                  />
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data first to view your dashboard.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="complete" className="space-y-4 md:space-y-6">
              {hasHabitData ? (
                <HabitCompletionInterface
                  habitStats={habitStats}
                  categories={categories}
                  habitMappings={habitMappings}
                  habitData={habitData}
                  onAddCompletion={addCompletion}
                  onRemoveCompletion={removeCompletion}
                  onBulkComplete={bulkComplete}
                  getCategoryById={getCategoryById}
                />
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data first to mark completions.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="heatmap" className="space-y-4 md:space-y-6">
              {hasHabitData ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">Heatmap Calendar</h2>
                    <TooltipHelp content={TOOLTIP_CONTENT.HEATMAP_CALENDAR} />
                  </div>
                  <HeatmapCalendar
                    habitData={habitData}
                    habitStats={habitStats}
                    selectedHabit={selectedHabitForHeatmap}
                    onHabitSelect={setSelectedHabitForHeatmap}
                    onDateSelect={(date, completions) => {
                      console.log(`Selected date: ${date}, completions:`, completions)
                    }}
                  />
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data first to view the heatmap calendar.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="upload" className="space-y-4 md:space-y-6">
              <FileUploadSection
                onFileUpload={handleFileUpload}
                isLoading={isLoading}
                error={error}
                fileName={fileName}
                hasData={hasHabitData}
                onReset={handleReset}
              />
              {!hasHabitData && !error && <InstructionsSection />}
            </TabsContent>

            <TabsContent value="categories" className="space-y-4 md:space-y-6">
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

            <TabsContent value="configure" className="space-y-4 md:space-y-6">
              {hasHabitData ? (
                <HabitCategoryAssignment
                  habits={habitStats}
                  categories={categories}
                  tags={tags}
                  habitMappings={habitMappings}
                  onUpdateMapping={updateHabitMapping}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                />
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data first to configure your habits.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="xp" className="space-y-4 md:space-y-6">
              {hasHabitData && habitMappings.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">XP Dashboard</h2>
                    <TooltipHelp content={TOOLTIP_CONTENT.XP_CALCULATION} />
                  </div>
                  <XPDashboard
                    categoryXPStats={categoryXPStats}
                    habitXPStats={habitXPStats}
                    categories={categories}
                    totalXP={totalXP}
                    overallLevel={overallLevel}
                    getCategoryById={getCategoryById}
                  />
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data and configure your habits first to view XP dashboard.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="analytics" className="space-y-4 md:space-y-6">
              {hasHabitData ? (
                <LazyAnalytics
                  habitData={habitData}
                  habitStats={habitStats}
                  categories={categories}
                  categoryXPStats={categoryXPStats}
                  habitXPStats={habitXPStats}
                  habitMappings={habitMappings}
                  getCategoryById={getCategoryById}
                />
              ) : (
                <Card>
                  <CardContent className="text-center py-8 md:py-12">
                    <p className="text-muted-foreground text-sm md:text-base">
                      Upload habit data first to view analytics.
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="guide" className="space-y-4 md:space-y-6">
              <XPExplanation />
            </TabsContent>

            <TabsContent value="settings" className="space-y-4 md:space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <SettingsPage
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    toggleTheme={() => setTheme((theme) => (theme === "dark" ? "light" : "dark"))}
                  />
                </div>

                {hasHabitData && (
                  <div>
                    <ImportExportManager
                      habitData={habitData}
                      habitStats={habitStats}
                      categories={categories}
                      tags={tags}
                      habitMappings={habitMappings}
                      onImportData={handleExportData}
                    />
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </main>

        {/* Level-up notifications */}
        {levelUpNotifications.map((notification) => {
          const category = getCategoryById(notification.categoryId)
          return category ? (
            <LevelUpNotification
              key={`${notification.categoryId}-${notification.newLevel}`}
              categoryId={notification.categoryId}
              newLevel={notification.newLevel}
              category={category}
              onDismiss={() => dismissLevelUpNotification(notification.categoryId, notification.newLevel)}
            />
          ) : null
        })}

        {/* Added onboarding tutorial */}
        <OnboardingTutorial isOpen={showTutorial} onClose={closeTutorial} />

        {/* Added feedback widget */}
        <FeedbackWidget onSubmitFeedback={handleFeedbackSubmit} />
      </div>
    </div>
  )
}

export default function HabitTracker() {
  return (
    <ErrorBoundary>
      <HabitTrackerContent />
    </ErrorBoundary>
  )
}
