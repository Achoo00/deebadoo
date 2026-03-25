"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Trash2, Plus, Calendar as CalendarIcon, StickyNote } from "lucide-react"
import type { HabitNote } from "@/lib/types"
import { format } from "date-fns"

interface NotesSectionProps {
  notes: HabitNote[]
  onAddNote: (note: Omit<HabitNote, "id" | "createdAt">) => void
  onDeleteNote: (id: string) => void
}

export function NotesSection({ notes, onAddNote, onDeleteNote }: NotesSectionProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [description, setDescription] = useState("")
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!description.trim()) return

    onAddNote({
      description,
      startDate,
      endDate,
    })

    setDescription("")
    setIsAdding(false)
  }

  return (
    <Card className="cyberpunk-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-primary">
              <StickyNote className="h-5 w-5" />
              Progress Notes
            </CardTitle>
            <CardDescription>Record key events or context for your journey</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAdding(!isAdding)}
            className="rounded-xl border-primary/50 text-primary hover:bg-primary/10"
          >
            {isAdding ? "Cancel" : <Plus className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isAdding && (
          <form onSubmit={handleSubmit} className="space-y-3 p-3 border border-primary/30 rounded-lg bg-black/40">
            <div className="space-y-1">
              <Label htmlFor="description" className="text-xs text-muted-foreground uppercase tracking-widest">
                Description
              </Label>
              <Textarea
                id="description"
                placeholder="What happened? (e.g., Sick day, Travel, New goal...)"
                value={description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
                className="bg-black/60 border-primary/20 focus:border-primary/50 text-sm h-20"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="startDate" className="text-xs text-muted-foreground uppercase tracking-widest">
                  Start Date
                </Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)}
                  className="bg-black/60 border-primary/20 focus:border-primary/50 text-xs h-8"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="endDate" className="text-xs text-muted-foreground uppercase tracking-widest">
                  End Date
                </Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)}
                  className="bg-black/60 border-primary/20 focus:border-primary/50 text-xs h-8"
                  required
                />
              </div>
            </div>
            <Button type="submit" className="w-full bg-primary/20 hover:bg-primary/30 text-primary border border-primary/50 h-8 text-xs">
              Add Log Entry
            </Button>
          </form>
        )}

        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {notes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border border-dashed border-primary/20 rounded-lg">
              <p className="text-sm">No notes recorded yet</p>
            </div>
          ) : (
            notes.map((note) => (
              <div key={note.id} className="group relative p-3 border border-primary/20 rounded-lg bg-black/20 hover:border-primary/40 transition-colors">
                <div className="flex justify-between items-start mb-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
                    <CalendarIcon className="h-3 w-3" />
                    <span>
                      {format(new Date(note.startDate), "MMM d")} - {format(new Date(note.endDate), "MMM d, yyyy")}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDeleteNote(note.id)}
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive/70 hover:text-destructive hover:bg-destructive/10 transition-opacity"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                  {note.description}
                </p>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
