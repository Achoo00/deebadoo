import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Check, Trash2, Zap, Clock } from "lucide-react"
import type { HabitStats, Category } from "@/lib/types"
import { cn } from "@/lib/utils"

interface HabitCompletionCardProps {
    habit: HabitStats
    selectedDate: Date
    isCompleted: boolean
    progress: { current: number; target: number; percentage: number }
    recencyStyles: string
    category?: Category
    lastCompletedTime: string
    difficultyColor: string
    difficulty: number
    estimatedTime?: number
    potentialXP: number
    onToggle: () => void
}

export function HabitCompletionCard({
    habit,
    selectedDate,
    isCompleted,
    progress,
    recencyStyles,
    category,
    lastCompletedTime,
    difficultyColor,
    difficulty,
    estimatedTime,
    potentialXP,
    onToggle,
}: HabitCompletionCardProps) {
    return (
        <Card className={cn("cyberpunk-card transition-all duration-300", recencyStyles)}>
            <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                    <div className="flex-1">
                        <CardTitle className="text-lg futuristic-font flex items-center gap-2">
                            {habit.habitName}
                            {category && (
                                <Badge variant="outline" className="text-xs">
                                    {category.icon} {category.name}
                                </Badge>
                            )}
                        </CardTitle>
                        <CardDescription className="terminal-font text-xs mt-1 space-y-1">
                            <div className="flex items-center gap-3">
                                <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {lastCompletedTime}
                                </span>
                                <span className={difficultyColor}>Difficulty: {difficulty}/10</span>
                                {estimatedTime && (
                                    <span className="flex items-center gap-1 text-cyan-500/80">
                                        <Clock className="h-3 w-3" />
                                        {estimatedTime}m
                                    </span>
                                )}
                            </div>
                            {!isCompleted && (
                                <div className="flex items-center gap-1 text-yellow-500/80">
                                    <Zap className="h-3 w-3" />
                                    <span>Reward: +{potentialXP} XP</span>
                                </div>
                            )}
                        </CardDescription>
                    </div>
                    <Button
                        variant={isCompleted ? "destructive" : "default"}
                        size="sm"
                        onClick={onToggle}
                        className="ml-2"
                    >
                        {isCompleted ? (
                            <>
                                <Trash2 className="h-4 w-4 mr-1" />
                                Undo
                            </>
                        ) : (
                            <>
                                <Check className="h-4 w-4 mr-1" />
                                Complete
                            </>
                        )}
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground terminal-font">Progress</span>
                        <span className="font-medium">
                            {progress.current}/{progress.target}
                        </span>
                    </div>
                    <Progress value={progress.percentage} className="h-2" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{Math.round(progress.percentage)}% complete</span>
                        {progress.current >= progress.target && (
                            <Badge variant="default" className="text-xs">
                                <Zap className="h-3 w-3 mr-1" />
                                Goal Met!
                            </Badge>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
