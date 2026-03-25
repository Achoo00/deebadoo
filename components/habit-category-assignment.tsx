"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Settings, Star, Tag, Loader2 } from "lucide-react"
import type { HabitStats, Category, Tag as TagType, HabitCategoryMapping } from "@/lib/types"

interface HabitCategoryAssignmentProps {
  habits: HabitStats[]
  categories: Category[]
  tags: TagType[]
  habitMappings: HabitCategoryMapping[]
  onUpdateMapping: (habitName: string, mapping: Partial<HabitCategoryMapping>) => void
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => TagType | undefined
}

export function HabitCategoryAssignment({
  habits,
  categories,
  tags,
  habitMappings,
  onUpdateMapping,
  getCategoryById,
  getTagById,
}: HabitCategoryAssignmentProps) {
  const [editingHabit, setEditingHabit] = useState<string | null>(null)
  const [tempMapping, setTempMapping] = useState<Partial<HabitCategoryMapping>>({})

  if (!habits) {
    return (
      <Card className="cyberpunk-card">
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading habit data...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (habits.length === 0) {
    return (
      <Card className="cyberpunk-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Habit Configuration
          </CardTitle>
          <CardDescription>No habits found. Upload your habit data to begin configuration.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    return (
      habitMappings.find((m) => m.habitName === habitName) || {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
      }
    )
  }

  const handleEditHabit = (habitName: string) => {
    const mapping = getHabitMapping(habitName)
    setEditingHabit(habitName)
    setTempMapping(mapping)
  }

  const handleSaveMapping = () => {
    if (editingHabit) {
      onUpdateMapping(editingHabit, tempMapping)
      setEditingHabit(null)
      setTempMapping({})
    }
  }

  const toggleCategory = (categoryId: string) => {
    const currentCategories = tempMapping.categoryIds || []
    const newCategories = currentCategories.includes(categoryId)
      ? currentCategories.filter((id) => id !== categoryId)
      : [...currentCategories, categoryId]

    setTempMapping((prev) => ({ ...prev, categoryIds: newCategories }))
  }

  const toggleTag = (tagId: string) => {
    const currentTags = tempMapping.tags || []
    const newTags = currentTags.includes(tagId) ? currentTags.filter((id) => id !== tagId) : [...currentTags, tagId]

    setTempMapping((prev) => ({ ...prev, tags: newTags }))
  }

  return (
    <Card className="cyberpunk-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 futuristic-font text-primary">
          <Settings className="h-5 w-5" />
          Neural Habit Configuration
        </CardTitle>
        <CardDescription>
          Assign categories, tags, and difficulty levels to your habits for better organization and XP tracking.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {habits.map((habit) => {
            const mapping = getHabitMapping(habit.habitName)
            const primaryCategory = mapping.primaryCategoryId ? getCategoryById(mapping.primaryCategoryId) : null

            return (
              <div key={habit.habitName} className="border border-primary/20 rounded-lg p-4 cyberpunk-card">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <h3 className="font-medium terminal-font">{habit.habitName}</h3>
                    {primaryCategory && (
                      <Badge variant="default" style={{ backgroundColor: primaryCategory.color }}>
                        <Star className="h-3 w-3 mr-1" />
                        {primaryCategory.name}
                      </Badge>
                    )}
                  </div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditHabit(habit.habitName)}
                        className="cyberpunk-button"
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Configure
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl w-[95vw] cyberpunk-card max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="futuristic-font text-primary">Configure {habit.habitName}</DialogTitle>
                        <DialogDescription>Set categories, tags, and difficulty for this habit.</DialogDescription>
                      </DialogHeader>

                      <div className="space-y-6">
                        {/* Categories */}
                        <div>
                          <Label className="text-base font-medium">Categories</Label>
                          <p className="text-sm text-muted-foreground mb-3">Select all applicable categories</p>
                          <div className="grid grid-cols-2 gap-2">
                            {categories.map((category) => (
                              <Button
                                key={category.id}
                                variant={tempMapping.categoryIds?.includes(category.id) ? "default" : "outline"}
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

                        {/* Primary Category */}
                        {tempMapping.categoryIds && tempMapping.categoryIds.length > 0 && (
                          <div>
                            <Label className="text-base font-medium">Primary Category (for XP)</Label>
                            <p className="text-sm text-muted-foreground mb-3">
                              Choose the main category for XP attribution
                            </p>
                            <Select
                              value={tempMapping.primaryCategoryId || ""}
                              onValueChange={(value) =>
                                setTempMapping((prev) => ({ ...prev, primaryCategoryId: value }))
                              }
                            >
                              <SelectTrigger className="cyberpunk-button">
                                <SelectValue placeholder="Select primary category" />
                              </SelectTrigger>
                              <SelectContent>
                                {tempMapping.categoryIds.map((categoryId) => {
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

                        {/* Tags */}
                        <div>
                          <Label className="text-base font-medium">Tags</Label>
                          <p className="text-sm text-muted-foreground mb-3">Add descriptive tags</p>
                          <div className="flex flex-wrap gap-2">
                            {tags.map((tag) => (
                              <Button
                                key={tag.id}
                                variant={tempMapping.tags?.includes(tag.id) ? "default" : "outline"}
                                size="sm"
                                onClick={() => toggleTag(tag.id)}
                                className="cyberpunk-button"
                                style={tempMapping.tags?.includes(tag.id) ? { backgroundColor: tag.color } : {}}
                              >
                                <Tag className="h-3 w-3 mr-1" />
                                {tag.name}
                              </Button>
                            ))}
                          </div>
                        </div>

                        {/* Estimated Time */}
                        <div>
                          <Label className="text-base font-medium">Estimated Time (minutes)</Label>
                          <p className="text-sm text-muted-foreground mb-3">
                            How long this habit takes to complete
                          </p>
                          <Input
                            type="number"
                            min={1}
                            value={tempMapping.estimatedTime || ""}
                            onChange={(e) => setTempMapping(prev => ({ ...prev, estimatedTime: parseInt(e.target.value) || undefined }))}
                            className="cyberpunk-input"
                            placeholder="e.g. 15"
                          />
                        </div>

                        {/* Frequency */}
                        <div>
                          <Label className="text-base font-medium">Frequency</Label>
                          <p className="text-sm text-muted-foreground mb-3">
                            Target completions per period
                          </p>
                          <div className="flex gap-4 items-center">
                            <div className="flex-1">
                              <Select
                                value={tempMapping.frequency?.period || "daily"}
                                onValueChange={(value: "daily" | "weekly" | "monthly") => 
                                  setTempMapping(prev => ({ 
                                    ...prev, 
                                    frequency: { period: value, target: prev.frequency?.target || 1 } 
                                  }))
                                }
                              >
                                <SelectTrigger className="cyberpunk-button">
                                  <SelectValue placeholder="Period" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="daily">Daily</SelectItem>
                                  <SelectItem value="weekly">Weekly</SelectItem>
                                  <SelectItem value="monthly">Monthly</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="w-24">
                              <Input
                                type="number"
                                min={1}
                                value={tempMapping.frequency?.target || 1}
                                onChange={(e) => 
                                  setTempMapping(prev => ({ 
                                    ...prev, 
                                    frequency: { period: prev.frequency?.period || "daily", target: parseInt(e.target.value) || 1 } 
                                  }))
                                }
                                className="cyberpunk-input"
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">times</span>
                          </div>
                        </div>

                        {/* Difficulty */}
                        <div>
                          <Label className="text-base font-medium">Difficulty Level</Label>
                          <p className="text-sm text-muted-foreground mb-3">
                            Affects XP multiplier (1 = Easy, 10 = Very Hard)
                          </p>
                          <div className="space-y-2">
                            <Slider
                              value={[tempMapping.difficulty || 5]}
                              onValueChange={([value]) => setTempMapping((prev) => ({ ...prev, difficulty: value }))}
                              max={10}
                              min={1}
                              step={1}
                              className="w-full"
                            />
                            <div className="flex justify-between text-sm text-muted-foreground">
                              <span>Easy (1)</span>
                              <span className="font-medium text-primary">Level {tempMapping.difficulty || 5}</span>
                              <span>Very Hard (10)</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <DialogFooter>
                        <Button variant="outline" onClick={() => setEditingHabit(null)} className="cyberpunk-button">
                          Cancel
                        </Button>
                        <Button onClick={handleSaveMapping} className="cyberpunk-button">
                          Save Configuration
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                {/* Current Configuration Display */}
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
                    <span>
                      XP Multiplier:{" "}
                      <span className="font-medium text-primary">{(mapping.difficulty * 0.1 + 0.5).toFixed(1)}x</span>
                    </span>
                    {mapping.estimatedTime && (
                      <span>
                        Time: <span className="font-medium text-primary">{mapping.estimatedTime}m</span>
                      </span>
                    )}
                    {mapping.frequency && (
                      <span>
                        Frequency: <span className="font-medium text-primary">{mapping.frequency.target}x {mapping.frequency.period}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
