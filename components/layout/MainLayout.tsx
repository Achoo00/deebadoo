import { ReactNode } from "react"
import { Header } from "./Header"

interface MainLayoutProps {
  children: ReactNode
  fileName?: string | null
  onReset: () => void
}

export function MainLayout({ children, fileName, onReset }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-black text-gray-100">
      <Header fileName={fileName} onReset={onReset} />
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
