"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Zap, Target, TrendingUp, Award, Calculator, BookOpen, Lightbulb } from "lucide-react"

export function XPExplanation() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            XP System Guide
          </CardTitle>
          <CardDescription>Understanding how experience points work in your habit tracker</CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="formulas">Formulas</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="tips">Tips</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                How XP Works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2 flex items-center gap-2">
                    <Target className="h-4 w-4 text-blue-500" />
                    Base System
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Every habit completion earns you experience points (XP). The amount depends on difficulty, timing,
                    and your consistency patterns.
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    Dynamic Scaling
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    The longer you wait between completions, the more XP you earn. This encourages getting back on track
                    after breaks.
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2 flex items-center gap-2">
                    <Award className="h-4 w-4 text-purple-500" />
                    Bonus Multipliers
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Maintain streaks and consistent patterns to earn bonus XP multipliers up to 350% of base XP.
                  </p>
                </div>

                <div className="p-4 border rounded-lg">
                  <h3 className="font-medium mb-2 flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-orange-500" />
                    Category Levels
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    XP accumulates in six life categories. Each category levels up independently, showing your balanced
                    development.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertTitle>Pro Tip</AlertTitle>
            <AlertDescription>
              Focus on consistency over perfection. Regular completion with occasional breaks often yields more XP than
              sporadic intense periods.
            </AlertDescription>
          </Alert>
        </TabsContent>

        <TabsContent value="formulas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                XP Calculation Formulas
              </CardTitle>
              <CardDescription>The mathematical formulas behind your XP calculations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Main Formula */}
              <div className="p-4 bg-muted rounded-lg">
                <h3 className="font-medium mb-2">Main XP Formula</h3>
                <code className="text-sm bg-background px-2 py-1 rounded">
                  XP = Base XP × Difficulty × (1 + Streak Bonus + Consistency Bonus)
                </code>
              </div>

              {/* Component Formulas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="p-3 border rounded-lg">
                    <h4 className="font-medium text-sm mb-1">Base XP</h4>
                    <code className="text-xs">10 points</code>
                    <p className="text-xs text-muted-foreground mt-1">Fixed base value for all habits</p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h4 className="font-medium text-sm mb-1">Difficulty Scaling</h4>
                    <code className="text-xs">base_difficulty × (1 + days_since_last ÷ 10)</code>
                    <p className="text-xs text-muted-foreground mt-1">Increases with time between completions</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3 border rounded-lg">
                    <h4 className="font-medium text-sm mb-1">Streak Bonus</h4>
                    <code className="text-xs">min(streak_days × 0.1, 2.0)</code>
                    <p className="text-xs text-muted-foreground mt-1">+10% per day, max 200%</p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h4 className="font-medium text-sm mb-1">Consistency Bonus</h4>
                    <code className="text-xs">min(consistency_score × 0.5, 1.5)</code>
                    <p className="text-xs text-muted-foreground mt-1">Up to +150% for regular patterns</p>
                  </div>
                </div>
              </div>

              {/* Example Calculation */}
              <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <h3 className="font-medium mb-2 text-blue-900 dark:text-blue-100">Example Calculation</h3>
                <div className="space-y-1 text-sm">
                  <p>Habit: "Exercise" (difficulty: 3, 5-day streak, 7 days since last completion)</p>
                  <p>• Base XP: 10</p>
                  <p>• Scaled Difficulty: 3 × (1 + 7÷10) = 3 × 1.7 = 5.1</p>
                  <p>• Streak Bonus: min(5 × 0.1, 2.0) = 0.5 (50%)</p>
                  <p>• Consistency Bonus: 0.8 × 0.5 = 0.4 (40%)</p>
                  <p className="font-medium pt-2 border-t">
                    Total XP: 10 × 5.1 × (1 + 0.5 + 0.4) = <Badge variant="secondary">97 XP</Badge>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Level Progression Formula</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-3 bg-muted rounded-lg">
                  <code className="text-sm">Required XP = 100 × (1.5 ^ (level - 1))</code>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                  <div className="p-2 border rounded text-center">
                    <p className="font-medium">Level 1</p>
                    <p className="text-muted-foreground">100 XP</p>
                  </div>
                  <div className="p-2 border rounded text-center">
                    <p className="font-medium">Level 2</p>
                    <p className="text-muted-foreground">150 XP</p>
                  </div>
                  <div className="p-2 border rounded text-center">
                    <p className="font-medium">Level 3</p>
                    <p className="text-muted-foreground">225 XP</p>
                  </div>
                  <div className="p-2 border rounded text-center">
                    <p className="font-medium">Level 4</p>
                    <p className="text-muted-foreground">338 XP</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Six Life Categories</CardTitle>
              <CardDescription>
                Your habits are organized into these core life areas for balanced development
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>💪</span> Health
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Physical fitness, nutrition, sleep, and medical care
                    </p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>📋</span> Organization
                    </h3>
                    <p className="text-sm text-muted-foreground">Planning, scheduling, cleaning, and life management</p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>⚡</span> Productivity
                    </h3>
                    <p className="text-sm text-muted-foreground">Work tasks, skill building, and goal achievement</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>🧠</span> Intelligence
                    </h3>
                    <p className="text-sm text-muted-foreground">Learning, reading, studying, and mental development</p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>🎨</span> Creativity
                    </h3>
                    <p className="text-sm text-muted-foreground">Art, music, writing, and creative expression</p>
                  </div>

                  <div className="p-3 border rounded-lg">
                    <h3 className="font-medium flex items-center gap-2">
                      <span>👥</span> Social
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Relationships, communication, and community involvement
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Alert>
            <Target className="h-4 w-4" />
            <AlertTitle>Balanced Development</AlertTitle>
            <AlertDescription>
              The radar chart shows your category balance. Aim for a roughly circular shape to ensure well-rounded
              personal development across all life areas.
            </AlertDescription>
          </Alert>
        </TabsContent>

        <TabsContent value="tips" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Maximizing XP</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Maintain Streaks</p>
                    <p className="text-xs text-muted-foreground">
                      Consistent daily completion builds powerful streak bonuses
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Strategic Breaks</p>
                    <p className="text-xs text-muted-foreground">
                      Occasional breaks increase difficulty multipliers when you return
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">High Difficulty Habits</p>
                    <p className="text-xs text-muted-foreground">
                      Set appropriate difficulty levels for challenging habits
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Building Consistency</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Regular Patterns</p>
                    <p className="text-xs text-muted-foreground">
                      Complete habits on predictable schedules for consistency bonuses
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Weekly Goals</p>
                    <p className="text-xs text-muted-foreground">Aim for at least 2 completions per week per habit</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-sm">Category Balance</p>
                    <p className="text-xs text-muted-foreground">
                      Spread habits across all six categories for balanced growth
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Understanding Your Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                  <h3 className="font-medium text-green-900 dark:text-green-100 mb-1">High XP Gains</h3>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    Getting back on track after breaks, maintaining long streaks, or completing difficult habits
                    consistently.
                  </p>
                </div>

                <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">Steady Progress</h3>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    Regular daily completions with moderate difficulty and good consistency patterns.
                  </p>
                </div>

                <div className="p-3 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                  <h3 className="font-medium text-yellow-900 dark:text-yellow-100 mb-1">Lower XP</h3>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    Very frequent completions of easy habits without breaks or challenges.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
