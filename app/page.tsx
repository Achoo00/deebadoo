'use client'

import { useState, useEffect, useCallback } from "react"
import type { HabitData, HabitCategoryMapping, Category, Tag } from "@/lib/types"
import type { ImportExportData, ImportMode } from "@/components/import-export/types"
import { Tabs, TabsContent } from "@/components/ui/tabs"

// Hooks
import { useHabitData } from "@/src/features/habits/hooks/useHabitData"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"
import { useFileOperations } from "@/hooks/use-file-operations"
import { useHabitOperations } from "@/src/features/habits/hooks/useHabitOperations"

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
import ImportExportManager from "@/components/import-export/components/ImportExportManager"

export default function CyberHabitTracker() {
  const [activeTab, setActiveTab] = useState("checklist")
  const [selectedWeekFromChart, setSelectedWeekFromChart] = useState<Date | null>(null)
  const [isFirstVisit, setIsFirstVisit] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)
  const [habitMappings, setHabitMappings] = useState<HabitCategoryMapping[]>([])
  
  // Handle file import - properly typed to match ImportExportManager's expectations
  const handleImport = useCallback(async (data: ImportExportData, mode: ImportMode): Promise<void> => {
    console.log('[handleImport] Starting import with mode:', mode);
    
    try {
      // If we have any data to import, this is no longer a first visit
      if (data.habitData || data.habitMappings || data.categories || data.tags) {
        console.log('[handleImport] Setting isFirstVisit to false - we have data to import');
        setIsFirstVisit(false);
      }
      
      // Handle habit data
      if (mode === 'replace') {
        console.log('[handleImport] Replacing existing data');
        // Clear existing data if in replace mode
        if (data.habitData) {
          setHabitData(data.habitData);
        } else {
          setHabitData({});
        }
      } else if (data.habitData) {
        console.log('[handleImport] Merging habit data');
        // Merge with existing data if in merge mode
        setHabitData(prev => ({
          ...prev,
          ...data.habitData
        }));
      }

      // Handle habit mappings
      if (data.habitMappings) {
        console.log('[handleImport] Updating habit mappings');
        if (mode === 'replace') {
          setHabitMappings([...data.habitMappings]);
        } else {
          setHabitMappings(prev => [
            ...prev,
            ...data.habitMappings!.filter(mapping => 
              !prev.some(p => p.habitName === mapping.habitName && 
                p.primaryCategoryId === mapping.primaryCategoryId)
            )
          ]);
        }
      }

      // Update other states as needed (categories, tags, etc.)
      if (data.categories && data.categories.length > 0) {
        console.log('[handleImport] Categories found in import:', data.categories.length);
        // Update categories if you have a categories state
      }

      if (data.tags && data.tags.length > 0) {
        console.log('[handleImport] Tags found in import:', data.tags.length);
        // Update tags if you have a tags state
      }

      // Log the updates for debugging
      console.log('[handleImport] Import completed successfully', {
        habitData: data.habitData ? Object.keys(data.habitData).length : 0,
        habitMappings: data.habitMappings ? data.habitMappings.length : 0,
        categories: data.categories ? data.categories.length : 0,
        tags: data.tags ? data.tags.length : 0
      });
      
    } catch (error) {
      console.error('[handleImport] Error during import:', error);
      // Re-throw to be handled by the ImportExportManager
      throw error;
    }
  }, [habitMappings]);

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
      setHabitMappings(config.habitMappings);
    }
  }, [])

  const {
    habitData = {},
    habitStats = [],
    isLoading,
    error,
    processFile,
    addHabit,
    removeHabit,
    editHabitName,
    addCompletion,
    removeCompletion,
    bulkComplete,
    resetData,
    setHabitData,
  } = useHabitData({
    onConfigurationsLoad: handleConfigurationsLoad
  })

  const {
    categories,
    tags,
    habitMappings: categoryHabitMappings,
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

  // Get file operations from the custom hook
  const { 
    fileName, 
    handleFileImport, 
    handleFileUpload, 
    handleExport 
  } = useFileOperations({
    processFile,
    resetData,
    success: true,
    onImport: handleImport,
    setHabitData,
    setHabitMappings,
    habitData,
    habitMappings
  });

  const { handleAddHabit, handleRemoveHabit, handleEditHabitName } = useHabitOperations();

  const hasHabitData = habitStats && habitStats.length > 0;
  
  // Debug logs for data flow
  useEffect(() => {
    console.group('[page.tsx] Data State');
    console.log('habitData:', habitData);
    console.log('habitStats:', habitStats);
    console.log('habitMappings:', habitMappings);
    console.log('categories:', categories);
    console.log('hasHabitData:', hasHabitData);
    console.groupEnd();
  }, [habitData, habitStats, habitMappings, categories, hasHabitData]);

  const handleReset = () => {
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
    <div>
      <MainLayout fileName={fileName} onReset={handleReset}>
      {isFirstVisit ? (
        <TerminalInterface
          onFileProcessed={async (e) => {
            console.log('File input changed, starting upload...');
            try {
              // Get the file from the input event
              const file = e.target.files?.[0];
              if (!file) {
                throw new Error('No file selected');
              }

              // Read the file contents
              const fileContent = await file.text();
              const importData = JSON.parse(fileContent) as ImportExportData;

              // Add missing properties required by handleFileUpload
              const uploadData = {
                ...importData,
                habitStats: [],
                totalCompletions: importData.metadata?.totalCompletions || 0,
                lastUpdated: new Date().toISOString()
              };
              
              // Pass the prepared data to handleFileUpload
              const result = await handleFileUpload(uploadData, 'replace');
              return { success: result.success };
            } catch (error) {
              console.error('Upload failed:', error);
              return { 
                success: false, 
                error: error instanceof Error ? error.message : 'Unknown error during upload' 
              };
            }
          }}
          onReset={handleReset}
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
                  habitMappings={habitMappings}
                  categories={categories}
                  tags={tags || []}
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
                  addCompletion={addCompletion}
                  removeCompletion={removeCompletion}
                  selectedWeekFromChart={selectedWeekFromChart}
                  setSelectedWeekFromChart={setSelectedWeekFromChart}
                  habitMappings={habitMappings}
                  categories={categories}
                  tags={tags}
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
                  onImport={handleImport}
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
    </div>
  );
}
