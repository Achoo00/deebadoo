"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { useHabitTrackerShortcuts } from "@/hooks/use-keyboard-shortcuts"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Settings, Keyboard, Database, Shield } from "lucide-react"

interface SettingsPageProps {
  activeTab: string
  setActiveTab: (tab: string) => void
  toggleTheme?: () => void
  onResetData: () => void
}

export function SettingsPage({ activeTab, setActiveTab, toggleTheme, onResetData }: SettingsPageProps) {
  const [isResetAlertOpen, setIsResetAlertOpen] = useState(false)

  const [settings, setSettings] = useState({
    notifications: true,
    autoSave: true,
    compactView: false,
    showXPAnimations: true,
    defaultView: "dashboard",
    dataRetention: "1year",
    exportFormat: "json",
  })

  const shortcuts = useHabitTrackerShortcuts(activeTab, setActiveTab, toggleTheme)

  const updateSetting = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6" />
        <h2 className="text-2xl font-bold">Settings & Preferences</h2>
      </div>

      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            General Settings
          </CardTitle>
          <CardDescription>Configure your habit tracker preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="notifications">Enable Notifications</Label>
              <p className="text-sm text-muted-foreground">Receive reminders and completion notifications</p>
            </div>
            <Switch
              id="notifications"
              checked={settings.notifications}
              onCheckedChange={(checked) => updateSetting("notifications", checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-save">Auto-save Changes</Label>
              <p className="text-sm text-muted-foreground">Automatically save changes as you make them</p>
            </div>
            <Switch
              id="auto-save"
              checked={settings.autoSave}
              onCheckedChange={(checked) => updateSetting("autoSave", checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="compact-view">Compact View</Label>
              <p className="text-sm text-muted-foreground">Use a more condensed layout to show more information</p>
            </div>
            <Switch
              id="compact-view"
              checked={settings.compactView}
              onCheckedChange={(checked) => updateSetting("compactView", checked)}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="xp-animations">XP Animations</Label>
              <p className="text-sm text-muted-foreground">Show animated XP gains and level-up effects</p>
            </div>
            <Switch
              id="xp-animations"
              checked={settings.showXPAnimations}
              onCheckedChange={(checked) => updateSetting("showXPAnimations", checked)}
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="default-view">Default View</Label>
            <Select value={settings.defaultView} onValueChange={(value) => updateSetting("defaultView", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select default view" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dashboard">Dashboard</SelectItem>
                <SelectItem value="complete">Complete Habits</SelectItem>
                <SelectItem value="analytics">Analytics</SelectItem>
                <SelectItem value="heatmap">Heatmap</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Keyboard Shortcuts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" />
            Keyboard Shortcuts
          </CardTitle>
          <CardDescription>Use these shortcuts to navigate quickly</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {shortcuts.map((shortcut, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-sm">{shortcut.description}</span>
                <div className="flex items-center gap-1">
                  {shortcut.ctrlKey && <Badge variant="outline">Ctrl</Badge>}
                  {shortcut.altKey && <Badge variant="outline">Alt</Badge>}
                  {shortcut.shiftKey && <Badge variant="outline">Shift</Badge>}
                  <Badge variant="outline">{shortcut.key.toUpperCase()}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Data Management
          </CardTitle>
          <CardDescription>Configure data storage and export preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="data-retention">Data Retention Period</Label>
            <Select value={settings.dataRetention} onValueChange={(value) => updateSetting("dataRetention", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select retention period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3months">3 Months</SelectItem>
                <SelectItem value="6months">6 Months</SelectItem>
                <SelectItem value="1year">1 Year</SelectItem>
                <SelectItem value="2years">2 Years</SelectItem>
                <SelectItem value="forever">Forever</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="export-format">Default Export Format</Label>
            <Select value={settings.exportFormat} onValueChange={(value) => updateSetting("exportFormat", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select export format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="json">JSON</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="xlsx">Excel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              Clear Cache
            </Button>
            <Button variant="outline" size="sm">
              Reset Settings
            </Button>
            <AlertDialog open={isResetAlertOpen} onOpenChange={setIsResetAlertOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  Clear All Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete all your habit data, including completions, categories, and settings.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onResetData}>Confirm</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>

      {/* Privacy & Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Privacy & Security
          </CardTitle>
          <CardDescription>Your data privacy and security settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">Data Storage</h4>
            <p className="text-sm text-muted-foreground">
              All your habit data is stored locally in your browser. No data is sent to external servers.
            </p>
          </div>

          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">Export Security</h4>
            <p className="text-sm text-muted-foreground">
              Exported files contain your personal habit data. Keep them secure and only share with trusted parties.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
