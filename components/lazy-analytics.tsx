"use client"

import { lazy, Suspense } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

const AnalyticsDashboard = lazy(() =>
  import("./analytics-dashboard").then((module) => ({ default: module.AnalyticsDashboard })),
)

interface LazyAnalyticsProps {
  habitData: any
  habitStats: any[]
  categories?: any[]
  categoryXPStats?: any[]
  habitXPStats?: any[]
  habitMappings?: any[]
  getCategoryById?: (id: string) => any
}

function AnalyticsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

export function LazyAnalytics({
  habitData,
  habitStats,
  categories = [],
  categoryXPStats = [],
  habitXPStats = [],
  habitMappings = [],
  getCategoryById,
}: LazyAnalyticsProps) {
  return (
    <Suspense fallback={<AnalyticsLoadingSkeleton />}>
      <AnalyticsDashboard
        habitData={habitData}
        habitStats={habitStats}
        categories={categories}
        categoryXPStats={categoryXPStats}
        habitXPStats={habitXPStats}
        habitMappings={habitMappings}
        getCategoryById={getCategoryById}
      />
    </Suspense>
  )
}
