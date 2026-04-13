// Package-scoped UI types — extend or specialize @project/types for the trip planner UI.

import type { Route, TransitEdge } from '@project/types';

export type ViewMode = 'metro' | 'geographic' | 'timeline' | 'comparison';

export interface RouteDisplayConfig {
  routeId: string;
  color: string;
  visible: boolean;
}

export interface ComputedRouteMetrics {
  route: Route;
  totalDurationMin: number;
  totalCostUsd: { min: number; max: number };
  adjustedRiskPct: number;
  segments: (TransitEdge & { computedDepartureUtc?: string })[];
}
