"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Plus, Edit2, Trash2, Download, Settings, Tag } from "lucide-react"
import type {
  HabitStats,
  Category,
  Tag as TagType,
  HabitCategoryMapping,
  HabitConfiguration,
  HabitConfigurationExport,
} from "@/lib/types"

interface HabitManagementProps {
  habitStats: HabitStats[]
  categories: Category[]
  tags: TagType[]
  habitMappings: HabitCategoryMapping[]
  onAddHabit: (habitName: string, configuration: Partial<HabitCategoryMapping>) => void
  onRemoveHabit: (habitName: string) => void
  onEditHabitName: (oldName: string, newName: string) => void
  onUpdateMapping: (habitName: string, mapping: Partial<HabitCategoryMapping>) => void
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => TagType | undefined
}

export function HabitManagement({
  habitStats,
  categories,
  tags,
  habitMappings,
  onAddHabit,
  onRemoveHabit,
  onEditHabitName,
  onUpdateMapping,
  getCategoryById,
  getTagById,
}: HabitManagementProps) {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingHabit, setEditingHabit] = useState<string | null>(null)
  const [newHabitName, setNewHabitName] = useState("")
  const [editHabitName, setEditHabitName] = useState("")
  const [newHabitConfig, setNewHabitConfig] = useState<Partial<HabitCategoryMapping>>({
    categoryIds: [],
    tags: [],
    difficulty: 5,
    frequency: { period: "daily", target: 1 },
  })

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    return (
      habitMappings.find((m) => m.habitName === habitName) || {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
        frequency: { period: "daily", target: 1 },
      }
    )
  }

  const handleAddHabit = () => {
    if (newHabitName.trim()) {
      onAddHabit(newHabitName.trim(), newHabitConfig)
      setNewHabitName("")
      setNewHabitConfig({
        categoryIds: [],
        tags: [],
        difficulty: 5,
        frequency: { period: "daily", target: 1 },
      })
      setShowAddDialog(false)
    }
  }

  const handleEditHabit = (habitName: string) => {
    setEditingHabit(habitName)
    setEditHabitName(habitName)
    setShowEditDialog(true)
  }

  const handleSaveEditHabit = () => {
    if (editingHabit && editHabitName.trim() && editHabitName !== editingHabit) {
      onEditHabitName(editingHabit, editHabitName.trim())
    }
    setEditingHabit(null)
    setEditHabitName("")
    setShowEditDialog(false)
  }

  const exportConfigurations = () => {
    const configurations: HabitConfiguration[] = habitStats.map((habit) => {
      const mapping = getHabitMapping(habit.habitName)
      return {
        habitName: habit.habitName,
        categories: mapping.categoryIds,
        primaryCategoryId: mapping.primaryCategoryId,
        tags: mapping.tags,
        difficulty: mapping.difficulty,
        estimatedTime: mapping.estimatedTime,
        frequency: mapping.frequency,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    })

    const exportData: HabitConfigurationExport = {
      habits: configurations,
      categories,
      tags,
      exportedAt: new Date().toISOString(),
      version: "1.0.0",
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `habit-configurations-${new Date().toISOString().split("T")[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const toggleCategory = (categoryId: string) => {
    const currentCategories = newHabitConfig.categoryIds || []
    const newCategories = currentCategories.includes(categoryId)
      ? currentCategories.filter((id) => id !== categoryId)
      : [...currentCategories, categoryId]
    setNewHabitConfig((prev) => ({ ...prev, categoryIds: newCategories }))
  }

  const toggleTag = (tagId: string) => {
    const currentTags = newHabitConfig.tags || []
    const newTags = currentTags.includes(tagId) ? currentTags.filter((id) => id !== tagId) : [...currentTags, tagId]
    setNewHabitConfig((prev) => ({ ...prev, tags: newTags }))
  }

  return (
    <Card className="cyberpunk-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 futuristic-font text-primary">
          <Settings className="h-5 w-5" />
          Neural Habit Management
        </CardTitle>
        <CardDescription>Add, edit, remove habits and export configurations for backup or sharing.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-4 mb-6">
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="cyberpunk-button">
                <Plus className="h-4 w-4 mr-2" />
                Add Habit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl cyberpunk-card">
              <DialogHeader>
                <DialogTitle className="futuristic-font text-primary">Add New Habit</DialogTitle>
                <DialogDescription>Create a new habit with categories, tags, and difficulty.</DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-2">
                {/* Left Column */}
                <div className="space-y-6">
                  <div>
                    <Label htmlFor="habit-name">Habit Name</Label>
                    <Input
                      id="habit-name"
                      value={newHabitName}
                      onChange={(e) => setNewHabitName(e.target.value)}
                      placeholder="Enter habit name"
                      className="cyberpunk-button"
                    />
                  </div>

                  <div>
                    <Label className="text-base font-medium">Categories</Label>
                    <p className="text-sm text-muted-foreground mb-3">Select applicable categories</p>
                    <div className="grid grid-cols-2 gap-2">
                      {categories.map((category) => (
                        <Button
                          key={category.id}
                          variant={newHabitConfig.categoryIds?.includes(category.id) ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleCategory(category.id)}
                          className="justify-start cyberpunk-button"
                        >
                          <span className="mr-2">{category.icon}</span>
                          {category.name}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {newHabitConfig.categoryIds && newHabitConfig.categoryIds.length > 0 && (
                    <div>
                      <Label className="text-base font-medium">Primary Category</Label>
                      <Select
                        value={newHabitConfig.primaryCategoryId || ""}
                        onValueChange={(value) => setNewHabitConfig((prev) => ({ ...prev, primaryCategoryId: value }))}
                      >
                        <SelectTrigger className="cyberpunk-button">
                          <SelectValue placeholder="Select primary category" />
                        </SelectTrigger>
                        <SelectContent>
                          {newHabitConfig.categoryIds.map((categoryId) => {
                            const category = getCategoryById(categoryId)
                            return category ? (
                              <SelectItem key={categoryId} value={categoryId}>
                                <div className="flex items-center gap-2">
                                  <span>{category.icon}</span>
                                  {category.name}
                                </div>
                              </SelectItem>
                            ) : null
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <Label className="text-base font-medium">Frequency Tags</Label>
                    <p className="text-sm text-muted-foreground mb-3">Select frequency and other tags</p>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Button
                          key={tag.id}
                          variant={newHabitConfig.tags?.includes(tag.id) ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleTag(tag.id)}
                          className="cyberpunk-button"
                          style={newHabitConfig.tags?.includes(tag.id) ? { backgroundColor: tag.color } : {}}
                        >
                          <Tag className="h-3 w-3 mr-1" />
                          {tag.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-medium">Difficulty Level</Label>
                    <p className="text-sm text-muted-foreground mb-3">Affects XP multiplier (1 = Easy, 10 = Very Hard)</p>
                    <div className="space-y-2">
                      <Slider
                        value={[newHabitConfig.difficulty || 5]}
                        onValueChange={([value]) => setNewHabitConfig((prev) => ({ ...prev, difficulty: value }))}
                        max={10}
                        min={1}
                        step={1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Easy (1)</span>
                        <span className="font-medium text-primary">Level {newHabitConfig.difficulty || 5}</span>
                        <span>Very Hard (10)</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-base font-medium">Estimated Time (minutes)</Label>
                    <p className="text-sm text-muted-foreground mb-3">How long this habit takes to complete</p>
                    <Input
                      type="number"
                      min={1}
                      value={newHabitConfig.estimatedTime || ""}
                      onChange={(e) => setNewHabitConfig((prev) => ({ ...prev, estimatedTime: parseInt(e.target.value) || undefined }))}
                      placeholder="e.g. 15"
                      className="cyberpunk-button max-w-[200px]"
                    />
                  </div>

                  <div>
                    <Label className="text-base font-medium">Frequency Target</Label>
                    <p className="text-sm text-muted-foreground mb-3">How often you expect to complete this</p>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={newHabitConfig.frequency?.target || 1}
                        onChange={(e) => setNewHabitConfig((prev) => ({ 
                          ...prev, 
                          frequency: { 
                            period: prev.frequency?.period || "daily", 
                            target: parseInt(e.target.value) || 1 
                          } 
                        }))}
                        className="cyberpunk-button w-[80px]"
                      />
                      <span className="text-muted-foreground">times per</span>
                      <Select
                        value={newHabitConfig.frequency?.period || "daily"}
                        onValueChange={(value: "daily" | "weekly" | "monthly") => setNewHabitConfig((prev) => ({ 
                          ...prev, 
                          frequency: { 
                            target: prev.frequency?.target || 1, 
                            period: value 
                          } 
                        }))}
                      >
                        <SelectTrigger className="cyberpunk-button w-[120px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">Day</SelectItem>
                          <SelectItem value="weekly">Week</SelectItem>
                          <SelectItem value="monthly">Month</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)} className="cyberpunk-button">
                  Cancel
                </Button>
                <Button onClick={handleAddHabit} className="cyberpunk-button">
                  Add Habit
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button onClick={exportConfigurations} variant="outline" className="cyberpunk-button bg-transparent">
            <Download className="h-4 w-4 mr-2" />
            Export Configurations
          </Button>
        </div>

        <div className="space-y-4">
          {habitStats.map((habit) => {
            const mapping = getHabitMapping(habit.habitName)
            const primaryCategory = mapping.primaryCategoryId ? getCategoryById(mapping.primaryCategoryId) : null

            return (
              <div key={habit.habitName} className="border border-primary/20 rounded-lg p-4 cyberpunk-card">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h3 className="font-medium terminal-font">{habit.habitName}</h3>
                    {primaryCategory && (
                      <Badge variant="default" style={{ backgroundColor: primaryCategory.color }}>
                        <span className="mr-1">{primaryCategory.icon}</span>
                        {primaryCategory.name}
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditHabit(habit.habitName)}
                      className="cyberpunk-button"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="cyberpunk-button text-red-400 border-red-400 bg-transparent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="cyberpunk-card">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-primary">Delete Habit</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{habit.habitName}"? This action cannot be undone and will
                            remove all completion data.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="cyberpunk-button">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onRemoveHabit(habit.habitName)}
                            className="cyberpunk-button bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                <div className="space-y-2">
                  {mapping.categoryIds.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-muted-foreground">Categories:</span>
                      {mapping.categoryIds.map((categoryId) => {
                        const category = getCategoryById(categoryId)
                        return category ? (
                          <Badge
                            key={categoryId}
                            variant="secondary"
                            style={{ backgroundColor: category.color + "20", color: category.color }}
                          >
                            <span className="mr-1">{category.icon}</span>
                            {category.name}
                          </Badge>
                        ) : null
                      })}
                    </div>
                  )}

                  {mapping.tags.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-muted-foreground">Tags:</span>
                      {mapping.tags.map((tagId) => {
                        const tag = getTagById(tagId)
                        return tag ? (
                          <Badge key={tagId} variant="outline" style={{ borderColor: tag.color, color: tag.color }}>
                            <Tag className="h-3 w-3 mr-1" />
                            {tag.name}
                          </Badge>
                        ) : null
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>
                      Difficulty: <span className="font-medium text-primary">{mapping.difficulty}/10</span>
                    </span>
                    {mapping.estimatedTime && (
                      <span>
                        Est. Time: <span className="font-medium text-primary">{mapping.estimatedTime} min</span>
                      </span>
                    )}
                    {mapping.frequency && (
                      <span>
                        Target: <span className="font-medium text-primary">{mapping.frequency.target}x / {mapping.frequency.period}</span>
                      </span>
                    )}
                    <span>
                      Total Completions: <span className="font-medium text-primary">{habit.totalCompletions}</span>
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Edit Habit Name Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="cyberpunk-card">
            <DialogHeader>
              <DialogTitle className="futuristic-font text-primary">Edit Habit Name</DialogTitle>
              <DialogDescription>Change the name of this habit.</DialogDescription>
            </DialogHeader>
            <div>
              <Label htmlFor="edit-habit-name">Habit Name</Label>
              <Input
                id="edit-habit-name"
                value={editHabitName}
                onChange={(e) => setEditHabitName(e.target.value)}
                className="cyberpunk-button"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEditDialog(false)} className="cyberpunk-button">
                Cancel
              </Button>
              <Button onClick={handleSaveEditHabit} className="cyberpunk-button">
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
