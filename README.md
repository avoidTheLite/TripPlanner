# Florence Trip Planner

A personal travel planning web app for comparing flight routes from Jacksonville (JAX) to Florence, Italy for a May 2026 trip.

## What it does

The app loads a structured dataset of airports, train stations, and transit legs, then lets you explore **five different JAX→Florence routing options** (via Rome, Milan, Venice, Naples, or direct to Florence) through four interactive views:

| View | Description |
|------|-------------|
| **Metro** | Beck-style schematic diagram (SVG) showing routes as a transit map |
| **Geographic** | Leaflet map with real-world coordinates and geodesic flight paths |
| **Timeline** | CSS grid showing each route as a horizontal time band |
| **Comparison** | Route cards side-by-side with cost ranges, durations, and a risk gauge |

A risk score is computed for each route based on connection count, on-time percentages, layover durations, and carrier reliability. A slide-out detail drawer shows full leg-level data for any selected route or node.

## Monorepo structure

```
Florence/
├── apps/
│   └── trip-planner/          # Main Vite + React app (@project/trip-planner)
│       └── src/
│           ├── components/    # TripHeader, ViewSwitcher, DetailDrawer, RiskPanel
│           ├── data/          # florence-trip-routes.json + loadTrip.ts (Zod parse)
│           ├── features/
│           │   ├── risk/      # computeRisk.ts, riskTiers.ts
│           │   └── routes/    # MetroView, GeoView, TimelineView, ComparisonView
│           └── stores/        # Zustand: useTripStore, useUIStore
├── packages/
│   ├── maps/                  # @project/maps — generic SVG topology renderer
│   ├── types/                 # @project/types — domain interfaces + Zod schemas
│   ├── tsconfig/              # Shared TypeScript config
│   └── eslint-config/         # Shared ESLint config
└── package.json               # pnpm workspace root
```

## Tech stack

- **React 19** + **TypeScript 5**
- **Vite 6** (dev server + build)
- **Tailwind CSS v4** (utility styling)
- **shadcn/ui** component primitives (class-variance-authority)
- **Zustand 5** (global state)
- **Leaflet / react-leaflet** (geographic map)
- **Zod 3** (runtime data validation)
- **Vitest** (unit tests)
- **pnpm workspaces** (monorepo)

## Getting started

### Prerequisites

- Node.js 20+
- pnpm 9+

### Install

```bash
cd ~/Florence
pnpm install
```

### Run dev server

```bash
pnpm dev
```

Opens at **http://localhost:5173**

### Other commands

```bash
pnpm build        # Production build (trip-planner)
pnpm test         # Run all workspace tests
pnpm typecheck    # TypeScript check across all packages
pnpm lint         # ESLint across all packages
```

## Data

All route data lives in `apps/trip-planner/src/data/florence-trip-routes.json`. It is snake_case JSON that gets transformed to camelCase by `camelcase-keys` and validated against Zod schemas in `loadTrip.ts` before being stored in Zustand.

The dataset includes:

- **Nodes** — airports (`JAX`, `ATL`, `FCO`, `MXP`, `VCE`, `NAP`, `FLR`) and train stations (`SMN`, `TERMINI`, `CENTRALE_MI`, etc.)
- **Edges** — individual transit legs with carrier, duration, cost range, on-time %, and luggage policy
- **Routes** — named collections of edges forming complete JAX→SMN itineraries

## Development status

- [x] Metro view (Beck-style SVG schematic)
- [x] Geographic view (Leaflet + geodesic paths)
- [x] Timeline view (CSS grid)
- [x] Comparison / Joni view (route cards + risk gauge)
- [ ] Route builder (drag-and-drop with @dnd-kit — Phase 6, in progress)
