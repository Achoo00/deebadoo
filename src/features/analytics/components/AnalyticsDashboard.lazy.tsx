"use client"

import { lazyWithPreload } from "@/src/shared/lib/performance"

/**
 * Lazy-loaded analytics dashboard with preload capability
 * Implements the performance and bundle strategy from Modularize.md
 */
export const AnalyticsDashboardLazy = lazyWithPreload(() =>
  import("@/components/analytics-dashboard").then((mod) => ({ default: mod.AnalyticsDashboard })),
)
