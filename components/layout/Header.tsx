import { Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

interface HeaderProps {
  fileName?: string | null
  onReset: () => void
}

export function Header({ fileName, onReset }: HeaderProps) {
  return (
    <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Zap className="h-6 w-6 text-cyan-400" />
          <h1 className="text-xl font-bold">v0 Habit Tracker</h1>
          {fileName && (
            <span className="ml-4 text-sm text-gray-400">
              {fileName}
              <button
                onClick={onReset}
                className="ml-2 text-xs text-red-400 hover:text-red-300"
              >
                (reset)
              </button>
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-green-500"></div>
            <span className="text-xs font-mono text-green-400">v0.1.0</span>
          </div>
        </div>
      </div>
    </header>
  )
}
