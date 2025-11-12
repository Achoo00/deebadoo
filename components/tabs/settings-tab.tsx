import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Settings, User, Bell, Database, Lock, Keyboard, Palette } from "lucide-react"
import { SettingsPage } from "@/components/settings-page"
import type { SettingsTabProps } from "./types"

export function SettingsTab({ activeTab, setActiveTab, onResetData }: SettingsTabProps) {
  const handleTabChange = (value: string) => {
    setActiveTab(value)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Customize your habit tracking experience
          </p>
        </div>
      </div>

      <Tabs 
        defaultValue="data" 
        value={activeTab}
        onValueChange={handleTabChange}
        className="space-y-4"
      >
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
          <TabsTrigger value="general" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            <span>General</span>
          </TabsTrigger>
          <TabsTrigger value="appearance" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            <span>Appearance</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <span>Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="shortcuts" className="flex items-center gap-2">
            <Keyboard className="h-4 w-4" />
            <span>Shortcuts</span>
          </TabsTrigger>
          <TabsTrigger value="data" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            <span>Data</span>
          </TabsTrigger>
          <TabsTrigger value="privacy" className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            <span>Privacy</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                General Settings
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
        </TabsContent>

        <TabsContent value="appearance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Appearance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Customize how the app looks and feels.</p>
              {/* Appearance settings will go here */}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <Card className="bg-black text-green-400 font-mono">
            <CardHeader className="border-b border-gray-800">
              <CardTitle className="flex items-center gap-2 text-green-400">
                <Database className="h-5 w-5" />
                <span>Data Terminal</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="p-4 space-y-2">
                <div className="flex items-baseline">
                  <span className="text-green-400 mr-2">$</span>
                  <span>habittracker data --import-json</span>
                </div>
                <div className="text-gray-400 text-sm">
                  Drag and drop your JSON file here or click to browse
                </div>
                <div className="border border-dashed border-gray-700 rounded p-8 text-center mt-4">
                  <Database className="h-12 w-12 mx-auto text-gray-600 mb-2" />
                  <p className="text-gray-400 mb-4">Drop your habit data JSON file here</p>
                  <label className="inline-flex items-center px-4 py-2 border border-gray-700 rounded-md text-sm font-medium text-gray-300 bg-gray-900 hover:bg-gray-800 cursor-pointer">
                    <span>Select File</span>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept=".json"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          // Handle file upload
                          console.log('File selected:', file.name);
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="mt-4">
                  <div className="flex items-center gap-4">
                    <Button variant="outline" className="text-green-400 border-green-400 hover:bg-green-400/10">
                      Import Data
                    </Button>
                    <Button variant="outline" className="text-blue-400 border-blue-400 hover:bg-blue-400/10"
                      onClick={() => {
                        // Handle export
                        console.log('Exporting data...');
                      }}
                    >
                      Export Data
                    </Button>
                  </div>
                </div>
              </div>
              <div className="bg-gray-900 p-4 border-t border-gray-800">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span>Status:</span>
                  <span className="text-green-400">Ready</span>
                  <span className="mx-2">|</span>
                  <span>Last backup: Never</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5" />
                Privacy & Security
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
        </TabsContent>
      </Tabs>
    </div>
  )
}
