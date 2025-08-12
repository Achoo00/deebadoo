"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Edit2, Trash2, Tag, Folder } from "lucide-react"
import type { Category, Tag as TagType } from "@/lib/types"

interface CategoryManagerProps {
  categories: Category[]
  tags: TagType[]
  onAddCategory: (category: Omit<Category, "id">) => void
  onUpdateCategory: (id: string, updates: Partial<Category>) => void
  onDeleteCategory: (id: string) => void
  onAddTag: (tag: Omit<TagType, "id">) => void
  onUpdateTag: (id: string, updates: Partial<TagType>) => void
  onDeleteTag: (id: string) => void
}

export function CategoryManager({
  categories,
  tags,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddTag,
  onUpdateTag,
  onDeleteTag,
}: CategoryManagerProps) {
  const [newCategory, setNewCategory] = useState({ name: "", color: "#3b82f6", icon: "📁", description: "" })
  const [newTag, setNewTag] = useState({ name: "", color: "#6b7280" })
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingTag, setEditingTag] = useState<TagType | null>(null)

  const handleAddCategory = () => {
    if (newCategory.name.trim()) {
      onAddCategory(newCategory)
      setNewCategory({ name: "", color: "#3b82f6", icon: "📁", description: "" })
    }
  }

  const handleAddTag = () => {
    if (newTag.name.trim()) {
      onAddTag(newTag)
      setNewTag({ name: "", color: "#6b7280" })
    }
  }

  const handleUpdateCategory = () => {
    if (editingCategory) {
      onUpdateCategory(editingCategory.id, editingCategory)
      setEditingCategory(null)
    }
  }

  const handleUpdateTag = () => {
    if (editingTag) {
      onUpdateTag(editingTag.id, editingTag)
      setEditingTag(null)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Folder className="h-5 w-5" />
          Category & Tag Management
        </CardTitle>
        <CardDescription>
          Organize your habits with categories and tags for better tracking and XP attribution.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="categories" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
          </TabsList>

          <TabsContent value="categories" className="space-y-4">
            {/* Add New Category */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg">
              <div>
                <Label htmlFor="category-name">Name</Label>
                <Input
                  id="category-name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Category name"
                />
              </div>
              <div>
                <Label htmlFor="category-color">Color</Label>
                <Input
                  id="category-color"
                  type="color"
                  value={newCategory.color}
                  onChange={(e) => setNewCategory((prev) => ({ ...prev, color: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="category-icon">Icon</Label>
                <Input
                  id="category-icon"
                  value={newCategory.icon}
                  onChange={(e) => setNewCategory((prev) => ({ ...prev, icon: e.target.value }))}
                  placeholder="📁"
                />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddCategory} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
            </div>

            {/* Categories List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category) => (
                <div key={category.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{category.icon}</span>
                      <span className="font-medium">{category.name}</span>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditingCategory(category)}>
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onDeleteCategory(category.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded" style={{ backgroundColor: category.color }} />
                  {category.description && <p className="text-sm text-muted-foreground">{category.description}</p>}
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="tags" className="space-y-4">
            {/* Add New Tag */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg">
              <div>
                <Label htmlFor="tag-name">Name</Label>
                <Input
                  id="tag-name"
                  value={newTag.name}
                  onChange={(e) => setNewTag((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Tag name"
                />
              </div>
              <div>
                <Label htmlFor="tag-color">Color</Label>
                <Input
                  id="tag-color"
                  type="color"
                  value={newTag.color}
                  onChange={(e) => setNewTag((prev) => ({ ...prev, color: e.target.value }))}
                />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddTag} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Tag
                </Button>
              </div>
            </div>

            {/* Tags List */}
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div key={tag.id} className="flex items-center gap-1">
                  <Badge
                    variant="secondary"
                    style={{ backgroundColor: tag.color + "20", color: tag.color, borderColor: tag.color }}
                  >
                    <Tag className="h-3 w-3 mr-1" />
                    {tag.name}
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={() => setEditingTag(tag)} className="h-6 w-6 p-0">
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => onDeleteTag(tag.id)} className="h-6 w-6 p-0">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Edit Category Dialog */}
        <Dialog open={!!editingCategory} onOpenChange={() => setEditingCategory(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Category</DialogTitle>
              <DialogDescription>Update the category details.</DialogDescription>
            </DialogHeader>
            {editingCategory && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-category-name">Name</Label>
                  <Input
                    id="edit-category-name"
                    value={editingCategory.name}
                    onChange={(e) => setEditingCategory((prev) => (prev ? { ...prev, name: e.target.value } : null))}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-category-color">Color</Label>
                  <Input
                    id="edit-category-color"
                    type="color"
                    value={editingCategory.color}
                    onChange={(e) => setEditingCategory((prev) => (prev ? { ...prev, color: e.target.value } : null))}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-category-icon">Icon</Label>
                  <Input
                    id="edit-category-icon"
                    value={editingCategory.icon}
                    onChange={(e) => setEditingCategory((prev) => (prev ? { ...prev, icon: e.target.value } : null))}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-category-description">Description</Label>
                  <Input
                    id="edit-category-description"
                    value={editingCategory.description || ""}
                    onChange={(e) =>
                      setEditingCategory((prev) => (prev ? { ...prev, description: e.target.value } : null))
                    }
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingCategory(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateCategory}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Tag Dialog */}
        <Dialog open={!!editingTag} onOpenChange={() => setEditingTag(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Tag</DialogTitle>
              <DialogDescription>Update the tag details.</DialogDescription>
            </DialogHeader>
            {editingTag && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-tag-name">Name</Label>
                  <Input
                    id="edit-tag-name"
                    value={editingTag.name}
                    onChange={(e) => setEditingTag((prev) => (prev ? { ...prev, name: e.target.value } : null))}
                  />
                </div>
                <div>
                  <Label htmlFor="edit-tag-color">Color</Label>
                  <Input
                    id="edit-tag-color"
                    type="color"
                    value={editingTag.color}
                    onChange={(e) => setEditingTag((prev) => (prev ? { ...prev, color: e.target.value } : null))}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingTag(null)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateTag}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
