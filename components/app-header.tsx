import { TrendingUp } from "lucide-react"

export function AppHeader() {
  return (
    <div className="text-center space-y-4">
      <div className="flex items-center justify-center gap-3">
        <TrendingUp className="h-8 w-8 text-primary" />
        <h1 className="text-4xl font-bold tracking-tight">Habit Analytics</h1>
      </div>
      <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
        Upload your habit tracking JSON file to analyze completion patterns, frequencies, and trends across all your
        habits.
      </p>
    </div>
  )
}
