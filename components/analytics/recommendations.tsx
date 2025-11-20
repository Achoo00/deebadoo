import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown } from "lucide-react"
import type { generateProductivityInsights } from "@/lib/analytics"
import type { Category } from "@/lib/types"

interface RecommendationsProps {
    insights: ReturnType<typeof generateProductivityInsights>
    habitTrends: any[]
    xpInsights: any
    getCategoryById?: (id: string) => Category | undefined
}

export function Recommendations({ insights, habitTrends, xpInsights, getCategoryById }: RecommendationsProps) {
    return (
        <>
            {/* Actionable Insights */}
            <Card>
                <CardHeader>
                    <CardTitle>Actionable Insights</CardTitle>
                    <CardDescription>Personalized recommendations based on your data</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                            <h3 className="font-medium text-blue-900 dark:text-blue-100">Peak Performance Day</h3>
                            <p className="text-sm text-blue-700 dark:text-blue-300">
                                You're most productive on {insights.bestDay.dayName}s with {insights.bestDay.completions} completions
                                on average. Consider scheduling important habits on this day.
                            </p>
                        </div>

                        <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                            <h3 className="font-medium text-yellow-900 dark:text-yellow-100">Improvement Opportunity</h3>
                            <p className="text-sm text-yellow-700 dark:text-yellow-300">
                                {insights.worstDay.dayName}s show lower productivity ({insights.worstDay.completions} completions). Try
                                adding easier habits or reducing your load on this day.
                            </p>
                        </div>

                        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                            <h3 className="font-medium text-green-900 dark:text-green-100">Consistency Champion</h3>
                            <p className="text-sm text-green-700 dark:text-green-300">
                                "{insights.mostConsistentHabit}" is your most consistent habit. Use this as a foundation to build other
                                habits around.
                            </p>
                        </div>

                        {insights.completionRate < 80 && (
                            <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg">
                                <h3 className="font-medium text-red-900 dark:text-red-100">Focus Needed</h3>
                                <p className="text-sm text-red-700 dark:text-red-300">
                                    Your completion rate is {insights.completionRate.toFixed(1)}%. Consider reducing the number of habits
                                    or adjusting your expectations to build momentum.
                                </p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Habit Recommendations */}
            <Card>
                <CardHeader>
                    <CardTitle>Smart Recommendations</CardTitle>
                    <CardDescription>Data-driven suggestions for habit optimization</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {[...habitTrends]
                            .filter((trend) => trend.overallTrend === "declining")
                            .slice(0, 3)
                            .map((trend) => (
                                <div key={trend.habitName} className="flex items-center gap-3 p-3 border rounded-lg">
                                    <TrendingDown className="h-4 w-4 text-red-500" />
                                    <div>
                                        <p className="font-medium">{trend.habitName}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Declining by {Math.abs(trend.trendPercentage).toFixed(1)}% - consider reducing difficulty or
                                            frequency
                                        </p>
                                    </div>
                                </div>
                            ))}

                        {[...habitTrends]
                            .filter((trend) => trend.overallTrend === "improving")
                            .slice(0, 2)
                            .map((trend) => (
                                <div key={trend.habitName} className="flex items-center gap-3 p-3 border rounded-lg">
                                    <TrendingUp className="h-4 w-4 text-green-500" />
                                    <div>
                                        <p className="font-medium">{trend.habitName}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Improving by {trend.trendPercentage.toFixed(1)}% - great momentum! Consider increasing difficulty
                                        </p>
                                    </div>
                                </div>
                            ))}
                    </div>
                </CardContent>
            </Card>
        </>
    )
}
