'use client'

import { useState, useEffect, useCallback } from "react"
import type { HabitData } from "@/lib/types"
import { Tabs, TabsContent } from "@/components/ui/tabs"

// Hooks
import { useHabitData } from "@/hooks/use-habit-data"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"
import { useFileOperations } from "@/hooks/use-file-operations"
import { useHabitOperations } from "@/hooks/use-habit-operations"

// Components
import { TerminalInterface } from "@/components/terminal-interface"
import { CardSkeleton } from "@/components/skeletons/LoadingSkeleton"
import { MainLayout } from "@/components/layout/MainLayout"
import { TabNavigation } from "@/components/navigation/TabNavigation"
import { TabContentWrapper } from "@/components/layout/TabContentWrapper"

// Tab components
import { 
  ChecklistTab,
  AnalyticsTab,
  XPTab,
  HabitManagementTab,
  CategoryManagementTab,
  ImportExportTab,
  SettingsTab
} from "@/components/tabs"

export default function CyberHabitTracker() {
  const [activeTab, setActiveTab] = useState("checklist")
  const [selectedWeekFromChart, setSelectedWeekFromChart] = useState<Date | null>(null)
  const [isFirstVisit, setIsFirstVisit] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)

  const handleConfigurationsLoad = useCallback((config: { categories?: any[], tags?: any[], habitMappings?: any[] }) => {
    console.log('Configurations loaded:', {
      categories: config.categories?.length,
      tags: config.tags?.length,
      habitMappings: config.habitMappings?.length
    })
    
    // Update categories if they exist in the config
    if (config.categories) {
      // Handle categories update if needed
    }
    
    // Update tags if they exist in the config
    if (config.tags) {
      // Handle tags update if needed
    }
    
    // Update habit mappings if they exist in the config
    if (config.habitMappings) {
      // Handle habit mappings update if needed
    }
  }, [])

  const {
    habitData,
    habitStats,
    processFile,
    resetData,
    setHabitData,
    setHabitStats,
    addCompletion,
    removeCompletion,
    bulkComplete,
  } = useHabitData({
    onConfigurationsLoad: handleConfigurationsLoad
  })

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
    addHabitMapping,
    removeHabitMapping,
    editHabitMapping,
    getCategoryById,
    getTagById,
  } = useCategories()

  const { habitXPStats, categoryXPStats, totalXP, overallLevel, levelUpNotifications, dismissLevelUpNotification } =
    useXPSystem(habitData, habitStats, habitMappings, categories)

  const { fileName, handleFileImport, handleFileUpload, handleExport } = useFileOperations({
    processFile,
    resetData
  })
  const { handleAddHabit, handleRemoveHabit, handleEditHabitName } = useHabitOperations()

  const hasHabitData = habitStats && habitStats.length > 0

  const handleReset = () => {
    // Reset logic here
    resetData()
    setIsFirstVisit(true)
  }

  // Update isFirstVisit when habit data is loaded
  useEffect(() => {
    if (!hasInitialized && habitStats) {
      console.log('Initial load - habitStats:', {
        hasHabitStats: !!habitStats,
        habitStatsLength: habitStats?.length,
        currentIsFirstVisit: isFirstVisit
      })
      
      if (habitStats.length > 0) {
        console.log('Found existing habits, setting isFirstVisit to false')
        setIsFirstVisit(false)
      }
      setHasInitialized(true)
    }
  }, [habitStats, hasInitialized, isFirstVisit])
  
  // Handle file upload success
  const handleFileUploadSuccess = useCallback((result: any) => {
    console.log('File upload successful, result:', result)
    
    // Update the first visit state if we have data
    if (result?.data?.habitData && Object.keys(result.data.habitData).length > 0) {
      console.log('Setting isFirstVisit to false because we have habit data')
      setIsFirstVisit(false)
    } else if (result?.data?.habitStats?.length > 0) {
      console.log('Setting isFirstVisit to false because we have habit stats')
      setIsFirstVisit(false)
    }
    
    console.log('State after update:', {
      habitDataCount: result?.data?.habitData ? Object.keys(result.data.habitData).length : 0,
      habitStatsCount: result?.data?.habitStats?.length || 0,
      isFirstVisit: false // We just set this to false above if we have data
    })
  }, [habitData, habitStats, isFirstVisit])

  // Debug logs for data flow
  console.log('Rendering with state:', {
    isFirstVisit,
    habitStats: habitStats?.length || 0,
    habitData: Object.keys(habitData || {}).length,
    categories: categories?.length || 0,
    tags: tags?.length || 0,
    habitMappings: habitMappings?.length || 0
  })

  return (
    <MainLayout fileName={fileName} onReset={handleReset}>
      {isFirstVisit ? (
        <TerminalInterface 
          onFileProcessed={async (e) => {
            console.log('File input changed, starting upload...')
            const result = await handleFileUpload(e)
            console.log('File upload result:', result)
            if (result?.success) {
              handleFileUploadSuccess(result)
            } else {
              console.error('File upload failed:', result?.error)
            }
            return result
          }}
          onReset={handleReset}
          fileName={fileName}
        />
      ) : (
        <Tabs
          defaultValue="checklist"
          className="space-y-6"
          value={activeTab}
          onValueChange={setActiveTab}
        >
          <TabNavigation
            activeTab={activeTab}
            levelUpNotifications={levelUpNotifications}
            onTabChange={setActiveTab}
            onExport={handleExport}
          />

          <TabContentWrapper>
              {/* Checklist Tab */}
              <TabsContent value="checklist">
                <ChecklistTab
                  habitData={habitData}
                  habitStats={habitStats}
                  selectedWeekFromChart={selectedWeekFromChart}
                  setSelectedWeekFromChart={setSelectedWeekFromChart}
                  addCompletion={addCompletion}
                  removeCompletion={removeCompletion}
                  bulkComplete={bulkComplete}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                />
              </TabsContent>

              {/* Analytics Tab */}
              <TabsContent value="analytics">
                <AnalyticsTab
                  habitData={habitData}
                  habitStats={habitStats}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                />
              </TabsContent>

              {/* XP Tab */}
              <TabsContent value="xp">
                <XPTab
                  habitData={habitData}
                  habitStats={habitStats}
                  habitXPStats={habitXPStats}
                  categoryXPStats={categoryXPStats}
                  totalXP={totalXP}
                  overallLevel={overallLevel}
                  levelUpNotifications={levelUpNotifications}
                  onDismissNotification={(categoryId) => dismissLevelUpNotification(categoryId, 0)}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                />
              </TabsContent>

              {/* Habit Management Tab */}
              <TabsContent value="habits">
                <HabitManagementTab
                  habitData={habitData}
                  habitStats={habitStats}
                  categories={categories}
                  tags={tags}
                  habitMappings={habitMappings}
                  onUpdateMapping={updateHabitMapping}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                  addHabit={handleAddHabit}
                  removeHabit={handleRemoveHabit}
                  editHabitName={handleEditHabitName}
                />
              </TabsContent>

              {/* Category Management Tab */}
              <TabsContent value="categories">
                <CategoryManagementTab
                  habitData={habitData}
                  habitStats={habitStats}
                  categories={categories}
                  tags={tags}
                  habitMappings={habitMappings}
                  addCategory={addCategory}
                  updateCategory={updateCategory}
                  deleteCategory={deleteCategory}
                  addTag={addTag}
                  updateTag={updateTag}
                  deleteTag={deleteTag}
                  addHabitMapping={addHabitMapping}
                  removeHabitMapping={removeHabitMapping}
                  editHabitMapping={editHabitMapping}
                  updateHabitMapping={updateHabitMapping}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                />
              </TabsContent>

              <TabsContent value="manage">
                <HabitManagementTab
                  habitData={habitData}
                  habitStats={habitStats}
                  categories={categories}
                  tags={tags}
                  habitMappings={habitMappings}
                  onUpdateMapping={updateHabitMapping}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                  addHabit={handleAddHabit}
                  removeHabit={handleRemoveHabit}
                  editHabitName={handleEditHabitName}
                />
              </TabsContent>

              <TabsContent value="export">
                <ImportExportTab
                  habitData={habitData}
                  habitStats={habitStats}
                  getCategoryById={getCategoryById}
                  getTagById={getTagById}
                  onImport={handleFileImport}
                  onExport={handleExport}
                  onReset={handleReset}
                />
              </TabsContent>

              <TabsContent value="system">
                <SettingsTab activeTab={activeTab} setActiveTab={setActiveTab} onResetData={resetData} />
              </TabsContent>
          </TabContentWrapper>
        </Tabs>
      )}
    </MainLayout>
  )
}
