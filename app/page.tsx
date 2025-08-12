"use client"

import type React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileUploadSection } from "@/components/file-upload-section"
import { AppHeader } from "@/components/app-header"
import { InstructionsSection } from "@/components/instructions-section"
import { CategoryManager } from "@/components/category-manager"
import { HabitCategoryAssignment } from "@/components/habit-category-assignment"
import { XPDashboard } from "@/components/xp-dashboard"
import { HabitDashboard } from "@/components/habit-dashboard"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import { LevelUpNotification } from "@/components/level-up-notification"
import { ErrorBoundary } from "@/components/error-boundary"
import { useHabitData } from "@/hooks/use-habit-data"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"

function HabitTrackerContent() {
  const { habitStats, isLoading, error, fileName, processFile, resetData } = useHabitData()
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

  const { habitXPStats, categoryXPStats, totalXP, overallLevel, levelUpNotifications, dismissLevelUpNotification } =
    useXPSystem(
      habitStats.length > 0 ? {} : null, // Simplified for now - would need actual habit data
      habitMappings,
      categories,
    )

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

  // Added mock habit data for analytics demonstration
  const mockHabitData =
    habitStats.length > 0
      ? {
          "2025-01-01": ["Workout", "Read", "Meditate"],
          "2025-01-02": ["Workout", "Skincare"],
          "2025-01-03": ["Read", "Meditate", "Piano"],
          "2025-01-04": ["Workout", "Read"],
          "2025-01-05": ["Meditate", "Piano", "Skincare"],
          "2025-01-06": ["Workout", "Read", "Meditate"],
          "2025-01-07": ["Piano", "Skincare"],
        }
      : {}

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <AppHeader />

        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="upload">Upload Data</TabsTrigger>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="configure">Configure</TabsTrigger>
            <TabsTrigger value="xp">XP System</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            {habitStats.length > 0 ? (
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
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">Upload habit data first to view your dashboard.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="upload" className="space-y-6">
            <FileUploadSection
              onFileUpload={handleFileUpload}
              isLoading={isLoading}
              error={error}
              fileName={fileName}
              hasData={habitStats.length > 0}
              onReset={handleReset}
            />

            {habitStats.length === 0 && !error && <InstructionsSection />}
          </TabsContent>

          <TabsContent value="categories" className="space-y-6">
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

          <TabsContent value="configure" className="space-y-6">
            {habitStats.length > 0 ? (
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
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">Upload habit data first to configure your habits.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="xp" className="space-y-6">
            {habitStats.length > 0 && habitMappings.length > 0 ? (
              <XPDashboard
                categoryXPStats={categoryXPStats}
                habitXPStats={habitXPStats}
                categories={categories}
                totalXP={totalXP}
                overallLevel={overallLevel}
                getCategoryById={getCategoryById}
              />
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">
                    Upload habit data and configure your habits first to view XP dashboard.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Added comprehensive analytics dashboard */}
          <TabsContent value="analytics" className="space-y-6">
            {habitStats.length > 0 ? (
              <AnalyticsDashboard habitData={mockHabitData} habitStats={habitStats} />
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">Upload habit data first to view analytics.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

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
