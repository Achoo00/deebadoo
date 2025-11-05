import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Settings } from "lucide-react"
import { SettingsPage } from "@/components/settings-page"
import type { SettingsTabProps } from "./types"

export function SettingsTab({ activeTab, setActiveTab, onResetData }: SettingsTabProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <span>Settings</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsPage 
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onResetData={onResetData}
          />
        </CardContent>
      </Card>
    </div>
  )
}
