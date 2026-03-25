import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Loader2 } from "lucide-react"
import type { HabitStats } from "@/lib/types"

interface BulkCompleteDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    habitStats: HabitStats[]
    selectedHabits: string[]
    setSelectedHabits: (habits: string[]) => void
    handleBulkComplete: () => void
    isProcessing?: boolean
    progress?: number
}

export function BulkCompleteDialog({
    open,
    onOpenChange,
    habitStats,
    selectedHabits,
    setSelectedHabits,
    handleBulkComplete,
    isProcessing = false,
    progress = 0,
}: BulkCompleteDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Bulk Complete Habits</DialogTitle>
                    <DialogDescription>
                        {isProcessing 
                            ? "Processing habits..." 
                            : "Select habits to mark as complete for the selected date"}
                    </DialogDescription>
                </DialogHeader>

                {isProcessing ? (
                    <div className="py-6 space-y-4">
                        <div className="flex items-center gap-2 text-sm text-cyan-400 font-medium">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Processing {progress}%</span>
                        </div>
                        <Progress value={progress} className="h-2 bg-zinc-800" />
                    </div>
                ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        {habitStats.map((habit) => (
                            <label
                                key={habit.habitName}
                                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-accent cursor-pointer"
                            >
                                <Checkbox
                                    id={habit.habitName}
                                    checked={selectedHabits.includes(habit.habitName)}
                                    disabled={isProcessing}
                                    onCheckedChange={(checked) => {
                                        if (checked) {
                                            setSelectedHabits([...selectedHabits, habit.habitName])
                                        } else {
                                            setSelectedHabits(selectedHabits.filter((name) => name !== habit.habitName))
                                        }
                                    }}
                                />
                                <span className="text-sm font-medium">{habit.habitName}</span>
                            </label>
                        ))}
                    </div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>
                        Cancel
                    </Button>
                    <Button onClick={handleBulkComplete} disabled={selectedHabits.length === 0 || isProcessing}>
                        {isProcessing ? "Completing..." : `Complete Selected (${selectedHabits.length})`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
