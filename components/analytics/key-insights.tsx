import { Card, CardContent } from "@/components/ui/card"
import { Calendar, Target, Zap, Hexagon, Award, Activity } from "lucide-react"
import type { generateProductivityInsights } from "@/lib/analytics"

interface KeyInsightsProps {
    insights: ReturnType<typeof generateProductivityInsights>
    xpInsights: {
        totalXP: number
        strongestCategory: any
        weakestCategory: any
        averageLevel: number
        balanceScore: number
    } | null
}

export function KeyInsights({ insights, xpInsights }: KeyInsightsProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-blue-500" />
                        <div>
                            <p className="text-sm text-muted-foreground">Best Day</p>
                            <p className="text-2xl font-bold">{insights.bestDay.dayName}</p>
                            <p className="text-xs text-muted-foreground">{insights.bestDay.completions} completions</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="p-6">
                    <div className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-green-500" />
                        <div>
                            <p className="text-sm text-muted-foreground">Completion Rate</p>
                            <p className="text-2xl font-bold">{insights.completionRate.toFixed(1)}%</p>
                            <p className="text-xs text-muted-foreground">vs expected</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {xpInsights && (
                <>
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2">
                                <Zap className="h-5 w-5 text-yellow-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Total XP</p>
                                    <p className="text-2xl font-bold">{xpInsights.totalXP.toLocaleString()}</p>
                                    <p className="text-xs text-muted-foreground">experience points</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2">
                                <Hexagon className="h-5 w-5 text-purple-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Balance Score</p>
                                    <p className="text-2xl font-bold">{Math.round(xpInsights.balanceScore)}%</p>
                                    <p className="text-xs text-muted-foreground">category balance</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}

            {!xpInsights && (
                <>
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2">
                                <Award className="h-5 w-5 text-yellow-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Most Consistent</p>
                                    <p className="text-lg font-bold truncate">{insights.mostConsistentHabit}</p>
                                    <p className="text-xs text-muted-foreground">habit</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2">
                                <Activity className="h-5 w-5 text-purple-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Daily Average</p>
                                    <p className="text-2xl font-bold">{insights.averageHabitsPerDay.toFixed(1)}</p>
                                    <p className="text-xs text-muted-foreground">habits/day</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    )
}
