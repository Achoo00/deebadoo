import { ReactNode } from "react"
import { ErrorBoundary } from "@/src/shared/components"

export function TabContentWrapper({ children }: { children: ReactNode }) {
  return <ErrorBoundary>{children}</ErrorBoundary>
}
