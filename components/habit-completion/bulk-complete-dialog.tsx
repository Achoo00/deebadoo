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
import type { HabitStats } from "@/lib/types"

interface BulkCompleteDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    habitStats: HabitStats[]
    selectedHabits: string[]
    setSelectedHabits: (habits: string[]) => void
    handleBulkComplete: () => void
}

export function BulkCompleteDialog({
    open,
    onOpenChange,
    habitStats,
    selectedHabits,
    setSelectedHabits,
    handleBulkComplete,
}: BulkCompleteDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Bulk Complete Habits</DialogTitle>
                    <DialogDescription>Select habits to mark as complete for the selected date</DialogDescription>
                </DialogHeader>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                    {habitStats.map((habit) => (
                        <label
                            key={habit.habitName}
                            className="flex items-center space-x-2 p-2 rounded-lg hover:bg-accent cursor-pointer"
                        >
                            <Checkbox
                                id={habit.habitName}
                                checked={selectedHabits.includes(habit.habitName)}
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
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button onClick={handleBulkComplete} disabled={selectedHabits.length === 0}>
                        Complete Selected ({selectedHabits.length})
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
