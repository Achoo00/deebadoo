import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Zap } from "lucide-react"
import { XPDashboard } from "@/components/xp-dashboard"
import type { 
  HabitXPStats, 
  CategoryXP, 
  XPLevelInfo, 
  HabitCategoryMapping, 
  Category, 
  HabitData, 
  HabitStats 
} from "@/lib/types"

interface XPTabProps {
  habitData: HabitData
  habitStats: HabitStats[]
  categories?: Category[]
  habitMappings?: HabitCategoryMapping[]
  habitXPStats?: HabitXPStats[]
  categoryXPStats?: CategoryXP[]
  totalXP?: number
  overallLevel: XPLevelInfo
  levelUpNotifications?: Array<{ categoryId: string; newLevel: number }>
  onDismissNotification?: (categoryId: string) => void
  getCategoryById?: (id: string) => Category | undefined
  getTagById?: (id: string) => { id: string; name: string; color: string } | undefined
}

export function XPTab({
  habitData,
  habitStats,
  categories = [],
  habitMappings = [],
  habitXPStats = [],
  categoryXPStats = [],
  totalXP = 0,
  overallLevel,
  levelUpNotifications = [],
  onDismissNotification,
  getCategoryById = () => undefined,
  getTagById,
}: XPTabProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            <span>XP Progress</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <XPDashboard
            habitXPStats={habitXPStats}
            categoryXPStats={categoryXPStats}
            totalXP={totalXP}
            overallLevel={overallLevel}
            levelUpNotifications={levelUpNotifications}
            onDismissNotification={onDismissNotification}
            getCategoryById={getCategoryById}
            categories={categories}
            habitMappings={habitMappings}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>XP Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Add XP breakdown components here */}
            <div className="text-sm text-muted-foreground">
              Detailed XP breakdown coming soon...
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
