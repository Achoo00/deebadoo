import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Check, Trash2, Zap, Clock, Loader2 } from "lucide-react"
import type { HabitStats, Category } from "@/lib/types"
import { cn } from "@/lib/utils"

interface HabitCompletionCardProps {
    habit: HabitStats
    selectedDate: Date
    isCompleted: boolean
    progress: { current: number; target: number; percentage: number; onTrackPct: number }
    recencyStyles: string
    category?: Category
    lastCompletedTime: string
    difficultyColor: string
    difficulty: number
    estimatedTime?: number
    potentialXP: number
    isProcessing?: boolean
    onToggle: () => void
}

const MAX_XP = 300

function getTrackBorderStyle(onTrackPct: number): string {
    if (onTrackPct >= 100) {
        return "!border-green-500/50 !shadow-[0_0_20px_rgba(34,197,94,0.15)] hover:!shadow-[0_0_30px_rgba(34,197,94,0.3)] hover:!border-green-500"
    } else if (onTrackPct >= 75) {
        return "!border-yellow-500/50 !shadow-[0_0_20px_rgba(234,179,8,0.15)] hover:!shadow-[0_0_30px_rgba(234,179,8,0.3)] hover:!border-yellow-500"
    } else {
        return "!border-red-500/50 !shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:!shadow-[0_0_30px_rgba(239,68,68,0.3)] hover:!border-red-500"
    }
}

export function HabitCompletionCard({
    habit,
    selectedDate,
    isCompleted,
    progress,
    category,
    lastCompletedTime,
    difficulty,
    estimatedTime,
    potentialXP,
    isProcessing = false,
    onToggle,
}: HabitCompletionCardProps) {
    const difficultyPct = (difficulty / 10) * 100
    const xpPct = Math.min((potentialXP / MAX_XP) * 100, 100)
    const trackBorderStyle = getTrackBorderStyle(progress.onTrackPct)

    return (
        <Card className={cn("cyberpunk-card transition-all duration-300", trackBorderStyle)}>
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
                                <span className="text-muted-foreground">Difficulty: {difficulty}/10</span>
                                {estimatedTime && (
                                    <span className="flex items-center gap-1 text-muted-foreground">
                                        <Clock className="h-3 w-3" />
                                        {estimatedTime}m
                                    </span>
                                )}
                            </div>
                            {!isCompleted && (
                                <div className="flex items-center gap-1 text-muted-foreground">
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
                        disabled={isProcessing}
                        className="ml-2 min-w-[80px]"
                    >
                        {isProcessing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isCompleted ? (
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
                    {/* Monthly Progress */}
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

                    {/* Difficulty Bar */}
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
                        <span>Difficulty</span>
                        <span>{difficulty}/10</span>
                    </div>
                    <Progress value={difficultyPct} className="h-0.5 [&>div]:bg-zinc-500" />

                    {/* XP Bar */}
                    {!isCompleted && (
                        <>
                            <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-1">
                                <span className="flex items-center gap-1"><Zap className="h-2.5 w-2.5" />XP Reward</span>
                                <span>+{potentialXP}</span>
                            </div>
                            <Progress value={xpPct} className="h-0.5 [&>div]:bg-zinc-500" />
                        </>
                    )}
                </div>

                {/* Processing Overlay/Progress Bar */}
                {isProcessing && (
                    <div className="absolute inset-0 bg-background/40 backdrop-blur-[1px] flex flex-col items-center justify-center rounded-lg z-10 p-4">
                        <div className="w-full space-y-2">
                            <div className="flex items-center justify-between text-[10px] text-cyan-400 font-bold uppercase tracking-widest">
                                <span className="flex items-center gap-1">
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    Synchronizing...
                                </span>
                            </div>
                            <Progress value={undefined} className="h-1 bg-zinc-800 [&>div]:bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]" />
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}

