import { CheckSquare, BarChart3, Zap, Plus, Cpu, Database, Settings, Download, Trophy } from "lucide-react"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface TabNavigationProps {
  activeTab: string
  levelUpNotifications: Array<{ categoryId: string; newLevel: number }>
  totalXP: number
  onTabChange: (value: string) => void
  onExport: () => void
}

export function TabNavigation({
  activeTab,
  levelUpNotifications,
  totalXP,
  onTabChange,
  onExport
}: TabNavigationProps) {
  return (
    <div className="flex items-center justify-between">
      <TabsList className="bg-gray-900/50">
        <TabsTrigger value="checklist" className="flex items-center gap-2">
          <CheckSquare className="h-4 w-4" />
          <span>Checklist</span>
        </TabsTrigger>
        <TabsTrigger value="analytics" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          <span>Analytics</span>
        </TabsTrigger>
        <TabsTrigger value="xp" className="flex items-center gap-2">
          <Zap className="h-4 w-4" />
          <span>XP</span>
          {levelUpNotifications.length > 0 && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500 text-xs text-gray-900">
              {levelUpNotifications.length}
            </span>
          )}
        </TabsTrigger>
        <TabsTrigger value="habits" className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          <span>Habits</span>
        </TabsTrigger>
        <TabsTrigger value="categories" className="flex items-center gap-2">
          <Cpu className="h-4 w-4" />
          <span>Categories</span>
        </TabsTrigger>
        <TabsTrigger value="terminal" className="flex items-center gap-2">
          <Database className="h-4 w-4" />
          <span>Data Upload</span>
        </TabsTrigger>
        <TabsTrigger value="settings" className="flex items-center gap-2">
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </TabsTrigger>
      </TabsList>
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="px-3 py-1 bg-yellow-500/10 text-yellow-500 border-yellow-500/20 hover:bg-yellow-500/20">
          <Trophy className="mr-2 h-3.5 w-3.5" />
          {totalXP.toLocaleString()} XP
        </Badge>
        <Button variant="outline" size="sm" onClick={onExport}>
          <Download className="mr-2 h-4 w-4" />
          Export Data
        </Button>
      </div>
    </div>
  )
}
