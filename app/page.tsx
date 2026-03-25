'use client'

import { useState, useEffect, useCallback } from "react"
import type { HabitData, HabitCategoryMapping, Category, Tag } from "@/lib/types"
import type { ImportExportData, ImportMode } from "@/components/import-export/types"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { format } from "date-fns"

// Hooks
import { useHabitData } from "@/src/features/habits/hooks/useHabitData"
import { useCategories } from "@/hooks/use-categories"
import { useXPSystem } from "@/hooks/use-xp-system"
import { useFileOperations } from "@/hooks/use-file-operations"
import { useNotes } from "@/src/features/habits/hooks/useNotes"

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
      loadConfigurations({ habitMappings: config.habitMappings });
    }
  }, [])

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
    loadConfigurations,
    getCategoryById,
    getTagById,
  } = useCategories()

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
    onConfigurationsLoad: handleConfigurationsLoad,
    habitMappings
  })

  const {
    notes,
    addNote,
    deleteNote
  } = useNotes()

  // Handle file import - properly typed to match ImportExportManager's expectations
  const handleImport = useCallback(async (data: ImportExportData, mode: ImportMode): Promise<void> => {
    console.log('[handleImport] Starting import with mode:', mode);

    try {
      // If we have any data to import, this is no longer a first visit
      if (data.habitData || data.habitMappings || data.categories || data.tags) {
        console.log('[handleImport] We have data to import');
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

      // Handle habit mappings - delegate to useCategories hook
      if (data.habitMappings) {
        console.log('[handleImport] Updating habit mappings');
        // Use loadConfigurations from useCategories to properly save mappings
        loadConfigurations({ habitMappings: data.habitMappings });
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
  }, [loadConfigurations])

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
    setHabitMappings: (value) => {
      // Handle both direct value and updater function
      if (typeof value === 'function') {
        const updatedMappings = value(habitMappings);
        loadConfigurations({ habitMappings: updatedMappings });
      } else {
        loadConfigurations({ habitMappings: value });
      }
    },
    habitData,
    habitMappings
  });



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
  }

  const handleRenameHabit = useCallback((oldName: string, newName: string) => {
    // Update data
    editHabitName(oldName, newName)
    // Update mapping
    editHabitMapping(oldName, newName)
  }, [editHabitName, editHabitMapping])

  const handleAddHabit = useCallback((habitName: string, configuration: Partial<HabitCategoryMapping>) => {
    // Add completion for today to initialize the habit in data
    const today = format(new Date(), 'yyyy-MM-dd')
    addCompletion(habitName, today)

    // Add mapping
    addHabitMapping(habitName, configuration)
  }, [addCompletion, addHabitMapping])

  const handleRemoveHabit = useCallback((habitName: string) => {
    // Remove from data
    removeHabit(habitName)

    // Remove mapping
    removeHabitMapping(habitName)
  }, [removeHabit, removeHabitMapping])

  // Update isFirstVisit when habit data is loaded
  useEffect(() => {
    if (!hasInitialized && habitStats) {
      console.log('Initial load - habitStats:', {
        hasHabitStats: !!habitStats,
        habitStatsLength: habitStats?.length,
      })

      if (habitStats.length > 0) {
        console.log('Found existing habits')
      }
      setHasInitialized(true)
    }
  }, [habitStats, hasInitialized])

  // Handle file upload success
  const handleFileUploadSuccess = useCallback((result: any) => {
    console.log('File upload successful, result:', result)

    console.log('State after update:', {
      habitDataCount: result?.data?.habitData ? Object.keys(result.data.habitData).length : 0,
      habitStatsCount: result?.data?.habitStats?.length || 0,
    })
  }, [habitData, habitStats])

  // Debug logs for data flow
  console.log('Rendering with state:', {
    habitStats: habitStats?.length || 0,
    habitData: Object.keys(habitData || {}).length,
    categories: categories?.length || 0,
    tags: tags?.length || 0,
    habitMappings: habitMappings?.length || 0
  })

  return (
    <div>
      <MainLayout fileName={fileName} onReset={handleReset}>
        <Tabs
          defaultValue="checklist"
          className="space-y-6"
          value={activeTab}
          onValueChange={setActiveTab}
        >
          <TabNavigation
            activeTab={activeTab}
            levelUpNotifications={levelUpNotifications}
            totalXP={totalXP}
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
                notes={notes}
                onAddNote={addNote}
                onDeleteNote={deleteNote}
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
                editHabitName={handleRenameHabit}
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
                editHabitName={handleRenameHabit}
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

            <TabsContent value="terminal">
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
            </TabsContent>
          </TabContentWrapper>
        </Tabs>
      </MainLayout>
    </div>
  );
}
