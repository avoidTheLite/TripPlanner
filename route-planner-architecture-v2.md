# Route Planner App — Architecture Spec (Revised)

> This spec defines the trip planner application. It follows the conventions
> in the JavaScript Style Guide and the SVG/Visualization Addendum. It
> consumes the Map Service (`@project/maps`) for all SVG rendering — it does
> not own SVG components directly.

---

## 1. Package Placement

The route planner is a new app in the monorepo:

```
apps/
  trip-planner/            # @project/trip-planner
    src/
      App.tsx
      config.ts
      types.ts             # package-scoped types extending @project/types
      data/
        florence-trip-routes.json
        loadTrip.ts
      features/
        routes/            # route comparison domain
        risk/              # risk calculation domain
        backup/            # backup strategy domain
      components/
        ui/                # shadcn primitives (pulled per styleguide)
        views/             # view-mode components
      hooks/
      stores/
packages/
  maps/                    # @project/maps — SVG map rendering service
  types/                   # @project/types — shared domain types
```

This follows the styleguide's monorepo structure: feature-based organization,
co-located hooks, no barrel exports, co-located tests.

---

## 2. Data Model

### 2.1 Domain Types (in `@project/types`)

These types are shared across any package that works with transit data.
Per the styleguide's three-tier type rule, they live in the shared types
package because they represent domain entities.

```typescript
// @project/types — transit.ts

export interface TransitNode {
  id: string;
  type: 'airport' | 'train_station' | 'bus_station';
  city: string;
  country: string;
  name?: string;
  lat: number;
  lng: number;
  hub?: boolean;
  timezone?: string;
}

export interface TransitEdge {
  id: string;
  from: string;                   // TransitNode.id
  to: string;                     // TransitNode.id
  mode: 'flight' | 'train' | 'bus' | 'taxi' | 'walk';
  carrier?: string;
  carrierCode?: string;
  service?: string;
  flightNumber?: string;
  durationMin: number;
  frequencyDaily?: number;
  scheduledDeparture?: string;
  scheduledArrival?: string;
  onTimePct?: number;
  delayAvgMin?: number;
  costRange?: { min: number; max: number; currency: string };
  luggage?: {
    free?: boolean;
    noLimit?: boolean;
    checkedFree?: number;
    checkedCost?: number;
  };
  seasonal?: boolean;
  seasonStart?: string;
  seasonEnd?: string;
  recommended?: boolean;
  notes?: string;
}

export interface Route {
  id: string;
  name: string;
  label: string;
  priority: number;
  segments: string[];             // ordered TransitEdge.id[]
  rebookingRiskPct: number;
  riskFactors: RiskFactors;
}

export interface RiskFactors {
  legDelayProbability: number[];
  connectionBufferMin: (number | null)[];
  sameDayAlternatives: number[];
  luggageTransfers: number;
  protectedTicket: boolean;
}

export interface BackupStrategy {
  primary: { carrier: string; booking: string };
  insurance: { carrier: string; costRangeUsd: [number, number]; cancelPolicy: string };
  rebookingCascade: { priority: number; destination: string; frequency: string }[];
}

export interface Trip {
  id: string;
  travelers: number;
  origin: TransitNode;
  destination: TransitNode;
  departureDate: string;
  nodes: TransitNode[];
  edges: TransitEdge[];
  routes: Route[];
  backupStrategy: BackupStrategy;
}
```

### 2.2 Zod Schemas (in `@project/types`)

Per the styleguide, Zod schemas live alongside the TypeScript interfaces.
All loaded trip data is validated at the boundary:

```typescript
// @project/types — transit.schemas.ts
import { z } from 'zod';

export const TransitNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['airport', 'train_station', 'bus_station']),
  city: z.string(),
  country: z.string().length(2),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  // ... remaining fields
});

export const TripSchema = z.object({
  id: z.string(),
  travelers: z.number().positive(),
  nodes: z.array(TransitNodeSchema),
  // ... remaining fields
});
```

### 2.3 Package-Scoped Types (in `apps/trip-planner/src/types.ts`)

Types specific to the trip planner's UI that extend domain types:

```typescript
// apps/trip-planner/src/types.ts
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
```

---

## 3. State Management

Per the styleguide: `useState` for local, Zustand for shared client state,
TanStack Query for server state.

### Trip Data Store (Zustand)

The loaded trip data is client-side state shared across many components.
This is not server state (no API), so Zustand is appropriate:

```typescript
// stores/useTripStore.ts
import { create } from 'zustand';
import type { Trip, ComputedRouteMetrics } from '../types.ts';

interface TripState {
  trip: Trip | null;
  computedMetrics: ComputedRouteMetrics[];
  loadTrip: (trip: Trip) => void;
}

export const useTripStore = create<TripState>((set) => ({
  trip: null,
  computedMetrics: [],
  loadTrip: (trip) => set({
    trip,
    computedMetrics: computeAllMetrics(trip),
  }),
}));
```

### UI State Store (Zustand)

```typescript
// stores/useUIStore.ts
interface UIState {
  viewMode: ViewMode;
  selectedRoutes: string[];
  hoveredNodeId: string | null;
  hoveredEdgeId: string | null;
  detailDrawerOpen: boolean;
  detailDrawerContent: { type: 'node' | 'edge' | 'route'; id: string } | null;
  setViewMode: (mode: ViewMode) => void;
  toggleRoute: (routeId: string) => void;
  setHoveredNode: (id: string | null) => void;
  // ...
}
```

Components subscribe to slices per the styleguide:

```tsx
// ✓ Preferred
const viewMode = useUIStore((state) => state.viewMode);

// ✗ Avoid
const store = useUIStore();
```

---

## 4. Component Tree

All components follow the styleguide: arrow functions, `Props` suffix,
explicit return types on exports, `cn()` for class composition, CVA for
variant-driven leaf components.

```
<App>                                    # thin — delegates to features
  <TripHeader />                         # trip name, date, origin → destination
  <ViewSwitcher />                       # tabs for view modes (shadcn Tabs)
  
  <MainCanvas>                           # renders active view
    {viewMode === 'metro' && <MetroView />}
    {viewMode === 'geographic' && <GeoView />}
    {viewMode === 'timeline' && <TimelineView />}
    {viewMode === 'comparison' && <ComparisonView />}
  </MainCanvas>
  
  <DetailDrawer />                       # slide-out detail panel (shadcn Sheet)
  <RiskPanel />                          # expandable risk breakdown
```

### Metro View — Consumes Map Service

The metro view does NOT render SVG directly. It converts trip data into the
map service's topology format and calls the map service:

```tsx
// features/routes/MetroView.tsx
import { useMap } from '@project/maps';
import { useTripStore } from '../../stores/useTripStore.ts';
import { tripToTopology } from './tripToTopology.ts';
import { routeStyleConfig } from './routeStyles.ts';

export const MetroView = (): React.JSX.Element => {
  const trip = useTripStore((s) => s.trip);
  if (!trip) return <EmptyState />;

  const topology = tripToTopology(trip);   // domain → generic topology

  const { svg, api } = useMap({
    data: topology,
    layout: { algorithm: 'schematic' },
    styles: routeStyleConfig,
    interactions: {
      onNodeClick: (id) => openNodeDetail(id),
      onEdgeHover: (id) => showEdgeTooltip(id),
    },
  });

  return (
    <div className="relative w-full h-[600px]">
      {svg}
      <RouteLegend routes={trip.routes} />
    </div>
  );
};
```

The `tripToTopology` function is a **pure transformer** — it converts
`Trip` domain data into the map service's `TopologyData` format. This
is the boundary between the trip planner domain and the map service.

### Comparison View — Pure DOM (No Map Service)

The comparison view is standard React/shadcn with no SVG:

```tsx
// features/routes/ComparisonView.tsx
export const ComparisonView = (): React.JSX.Element => {
  const metrics = useTripStore((s) => s.computedMetrics);
  const selected = useUIStore((s) => s.selectedRoutes);

  const compared = metrics.filter((m) => selected.includes(m.route.id));

  return (
    <div className="grid grid-cols-2 gap-6 p-6">
      {compared.map((m) => (
        <RouteCard key={m.route.id} metrics={m} />
      ))}
    </div>
  );
};
```

### Route Builder — DnD Kit

Per the styleguide addendum, uses `@dnd-kit/core`:

```tsx
// features/routes/RouteBuilder.tsx
import { DndContext } from '@dnd-kit/core';

export const RouteBuilder = (): React.JSX.Element => (
  <DndContext onDragEnd={handleDragEnd}>
    <AvailableSegments />
    <RouteCanvas />
  </DndContext>
);
```

---

## 5. Risk Calculation

Risk computation is a pure function in `features/risk/`. No React, no
side effects, fully testable with Vitest (co-located `.test.ts` files per
styleguide).

```typescript
// features/risk/computeRisk.ts

export const computeLegRisk = (
  edge: TransitEdge,
  connectionBufferMin: number | null,
  sameDayAlternatives: number,
): number => {
  const delayProb = 1 - (edge.onTimePct ?? 80) / 100;
  const missProb = connectionBufferMin !== null
    ? Math.max(0, 1 - connectionBufferMin / 120)
    : 0;
  const recoveryProb = Math.min(1, sameDayAlternatives / 10);

  return delayProb * missProb * (1 - recoveryProb);
};

export const computeRouteRisk = (
  route: Route,
  edges: TransitEdge[],
): number => {
  const legRisks = route.segments.map((segId, i) => {
    const edge = edges.find((e) => e.id === segId)!;
    return computeLegRisk(
      edge,
      route.riskFactors.connectionBufferMin[i],
      route.riskFactors.sameDayAlternatives[i],
    );
  });

  return 1 - legRisks.reduce((acc, r) => acc * (1 - r), 1);
};

export const computeAdjustedRisk = (
  baseRisk: number,
  hasBackupCoverage: boolean,
): number => {
  return hasBackupCoverage ? baseRisk * 0.2 : baseRisk;
};
```

### Risk Display Tiers

```typescript
// features/risk/riskTiers.ts
export const getRiskTier = (pct: number) => {
  if (pct <= 5) return { label: 'Very low', variant: 'success' as const };
  if (pct <= 10) return { label: 'Low', variant: 'info' as const };
  if (pct <= 20) return { label: 'Moderate', variant: 'warning' as const };
  if (pct <= 35) return { label: 'Elevated', variant: 'destructive' as const };
  return { label: 'High', variant: 'destructive' as const };
};
```

The `variant` values align with the shadcn/ui and CVA variant names from the
styleguide's button/badge definitions.

---

## 6. Domain ↔ Map Service Boundary

The trip planner owns domain logic. The map service owns rendering. The
boundary is the **topology transformer**:

```
Trip (domain)                    Map Service (generic)
─────────────                    ─────────────────────
TransitNode[]      ──────►       TopologyData.nodes[]
TransitEdge[]      ──────►       TopologyData.edges[]
Route[]            ──────►       StyleConfig (colors, line styles per route)
InteractionConfig  ──────►       InteractionConfig (click/hover handlers)
```

The transformer is a pure function:

```typescript
// features/routes/tripToTopology.ts
import type { Trip } from '@project/types';
import type { TopologyData } from '@project/maps';

export const tripToTopology = (trip: Trip): TopologyData => ({
  nodes: trip.nodes.map((n) => ({
    id: n.id,
    label: n.name ?? n.city,
    type: n.type,
    position: { x: n.lng, y: n.lat },
    metadata: { country: n.country, hub: n.hub },
  })),
  edges: trip.edges.map((e) => ({
    id: e.id,
    from: e.from,
    to: e.to,
    label: e.carrier,
    type: e.mode,
    metadata: {
      durationMin: e.durationMin,
      carrier: e.carrier,
      service: e.service,
    },
  })),
  layout: { algorithm: 'schematic' },
});
```

This means:
- The map service never imports `@project/types` transit interfaces
- The trip planner never imports `@project/maps` internal SVG components
- The boundary is a data transformation, fully testable without rendering
- A new consumer (Risk game, supply chain) writes its own transformer

---

## 7. Route Color System

Route colors are defined in the trip planner (domain concern), then passed
to the map service as style configuration. The colors reference the
styleguide's HSL custom property pattern:

```typescript
// features/routes/routeStyles.ts
export const ROUTE_COLORS = {
  'route-a-fco': { hue: 221, sat: 54, light: 50, label: 'Rome + Train' },
  'route-b-flr': { hue: 0, sat: 30, light: 45, label: 'Direct to Florence' },
  'route-c-mxp': { hue: 152, sat: 55, light: 35, label: 'Milan + Train' },
  'route-d-vce': { hue: 178, sat: 70, light: 35, label: 'Venice + Train' },
  'route-e-nap': { hue: 36, sat: 75, light: 48, label: 'Naples + Train' },
} as const;
```

These are registered as CSS custom properties at mount time so they integrate
with Tailwind's `hsl(var(...))` syntax per the styleguide's theming pattern.

---

## 8. Testing Strategy

Per the styleguide: Vitest, co-located test files, RTL for components,
MSW for API mocking (though this app has no API layer in v1).

### Unit Tests

```
features/risk/computeRisk.test.ts        # risk math
features/routes/tripToTopology.test.ts   # domain → topology transformer
features/routes/routeMetrics.test.ts     # cost/time aggregation
```

### Component Tests

```
components/views/ComparisonView.test.tsx  # renders route cards, shows risk
components/views/TimelineView.test.tsx    # renders timeline bars
```

### Integration Tests

```
features/routes/MetroView.integration.test.tsx
  # loads trip JSON → transforms → passes to map service → renders
```

The map service has its own test suite — the trip planner tests verify
the transformer output and the wiring, not the SVG rendering.

---

## 9. May 3, 2026 — Hardcoded Test Case

The `florence-trip-routes.json` file in `data/` is the seed dataset. The
app should load this by default and display the comparison between:

- **Route A** (FCO + Train): JAX 2PM → ATL 3:15PM → DL214 4:20PM → FCO 7:35AM+1 → train → Florence ~11AM
- **Route B** (Direct FLR): JAX → ATL → Euro hub → FLR, 3 flights, ~28% risk

The comparison view should auto-select these two routes and show Route A
as "Recommended" with a badge.

This test case validates the full pipeline: data loading → Zod validation →
store hydration → metric computation → topology transformation → map rendering
→ comparison view rendering.
