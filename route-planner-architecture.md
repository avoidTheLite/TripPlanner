# Route Planner App — Architecture Spec
## Agent Prompt: Build a Multi-Modal Transit Route Comparison Tool

---

## Context for the Agent

You are building a React application within an existing 1000-line Node/React monorepo. The app is a **multi-modal transit route comparison tool** that visualizes and compares different ways to get from an origin to a destination using mixed transport modes (flights, trains, buses, ferries). The visual language is inspired by **classic London Underground / UK metro maps** — clean, geometric, color-coded route lines with interchange nodes.

The first (and test) dataset is a trip from **Jacksonville, Florida to Florence, Italy** with 5 possible routes involving combinations of flights and Italian high-speed trains. The data is provided as a JSON file (`florence-trip-routes.json`).

The user (Justin) is a developer building this for personal trip planning with his wife Joni. The app should be both functional for real decision-making AND visually impressive — something they'd enjoy using together.

---

## 1. Data Model

### 1.1 Core Entities

```typescript
// A physical location where transit connections happen
interface TransitNode {
  id: string;                    // "JAX", "ATL", "FCO", "TERMINI", "SMN"
  type: "airport" | "train_station" | "bus_station" | "ferry_terminal";
  city: string;
  country: string;
  name?: string;                 // "Firenze Santa Maria Novella"
  lat: number;
  lng: number;
  hub?: boolean;                 // Major interchange point
  timezone?: string;
}

// A single connection between two nodes
interface TransitEdge {
  id: string;
  from: string;                  // node ID
  to: string;                    // node ID
  mode: "flight" | "train" | "bus" | "ferry" | "taxi" | "walk";
  carrier?: string;              // "Delta", "Trenitalia"
  carrier_code?: string;         // "DL", "WN"
  service?: string;              // "Frecciarossa", "Leonardo Express"
  flight_number?: string;        // "DL214"
  
  // Timing
  duration_min: number;
  frequency_daily?: number;      // How many services per day
  frequency_min?: number;        // Interval between services in minutes
  scheduled_departure?: string;  // "16:20" (for specific flights)
  scheduled_arrival?: string;    // "07:35+1"
  operating_hours?: { first: string; last: string };
  
  // Reliability
  on_time_pct?: number;          // 0-100
  delay_avg_min?: number;
  
  // Cost
  cost_range?: { min: number; max: number; currency: string };
  cost_fixed?: number;
  
  // Luggage
  luggage?: {
    free?: boolean;
    no_limit?: boolean;
    checked_free?: number;
    checked_cost?: number;
    carry_on?: boolean;
  };
  
  // Metadata
  seasonal?: boolean;
  season_start?: string;         // "03-01"
  season_end?: string;           // "10-31"
  operates_sunday?: boolean;
  recommended?: boolean;
  notes?: string;
}

// A complete path from origin to destination (ordered list of edges)
interface Route {
  id: string;
  name: string;                  // "Rome FCO + Train"
  label: string;                 // "Recommended"
  priority: number;              // Sort order (1 = best)
  segments: string[];            // Ordered edge IDs
  
  // Computed (derived from segments)
  total_legs: number;
  flights: number;
  trains: number;
  total_duration_estimate_min: number;
  
  // Risk model
  rebooking_risk_pct: number;    // 0-100
  risk_factors: {
    leg_delay_probability: number[];
    connection_buffer_min: (number | null)[];
    same_day_alternatives: number[];
    luggage_transfers: number;
    protected_ticket: boolean;
  };
}

// The backup/insurance strategy for the first leg
interface BackupStrategy {
  primary: { carrier: string; booking: string };
  insurance: { carrier: string; cost_range_usd: number[]; cancel_policy: string };
  rebooking_cascade: { priority: number; destination: string; frequency: string }[];
}

// Top-level trip configuration
interface Trip {
  id: string;
  travelers: number;
  origin: TransitNode;
  destination: TransitNode;
  departure_date: string;
  nodes: TransitNode[];
  edges: TransitEdge[];
  routes: Route[];
  backup_strategy: BackupStrategy;
}
```

### 1.2 Derived / Computed Data

The app should compute these from the raw data:

- **Route cost totals**: Sum edge costs across each route for `n` travelers
- **Route time totals**: Sum edge durations + estimated connection times
- **Risk scores**: Computed from the probability model (see Risk section below)
- **Metro map coordinates**: Transform lat/lng into schematic positions (Beck-style)
- **Segment overlap detection**: Which routes share which edges (for visual bundling)

### 1.3 State Management

```typescript
interface AppState {
  trip: Trip;                      // Loaded from JSON
  selectedRoutes: string[];         // Currently visible/compared route IDs
  hoveredNode: string | null;       // Node being hovered (highlights connections)
  hoveredEdge: string | null;       // Edge being hovered
  dragState: DragState | null;      // For drag-and-drop route building
  viewMode: "metro" | "geographic" | "timeline" | "comparison";
  filters: {
    maxFlights: number;
    maxTrains: number;
    maxRisk: number;
    maxDuration: number;
  };
}

interface DragState {
  routeId: string;                  // Route being modified
  segmentIndex: number;             // Which segment is being swapped
  candidateEdges: string[];         // Valid replacement edges
}
```

---

## 2. Component Tree

```
<App>
  ├── <TripHeader>                          // Trip name, date, travelers, origin→destination
  │
  ├── <ViewSwitcher>                        // Tabs: Metro Map | Geographic | Timeline | Compare
  │
  ├── <MainCanvas>                          // Fills viewport, contains the active view
  │   ├── <MetroMapView>                    // DEFAULT VIEW — UK metro style
  │   │   ├── <MetroGrid>                   // Background grid/pattern
  │   │   ├── <RouteLines>                  // SVG route paths (colored, bundled where shared)
  │   │   │   └── <RouteLine>              // Single route as a metro line
  │   │   │       └── <EdgeSegment>        // Line segment between two nodes
  │   │   ├── <InterchangeNodes>           // Station circles at connection points
  │   │   │   └── <StationNode>            // Individual station (click = show alternatives)
  │   │   ├── <NodeLabels>                 // Station names (Beck-style offset labels)
  │   │   ├── <RouteLegend>               // Color key + route names
  │   │   └── <MetroTooltip>              // Hover detail panel
  │   │
  │   ├── <GeographicMapView>              // Real map with route overlays
  │   │   └── (Mapbox/Leaflet + route polylines)
  │   │
  │   ├── <TimelineView>                   // Horizontal timeline showing each route
  │   │   ├── <TimelineRow>                // One route as a horizontal bar
  │   │   │   └── <TimelineSegment>        // Colored block per leg
  │   │   └── <TimeAxis>                   // Hours/time labels
  │   │
  │   └── <ComparisonView>                 // Side-by-side cards (the "Joni view")
  │       ├── <RouteCard>                  // Single route summary card
  │       │   ├── <RouteSteps>             // Visual step list (flight → train → train)
  │       │   ├── <RiskGauge>              // Circular risk % indicator
  │       │   ├── <CostSummary>            // Total cost for 2 travelers
  │       │   └── <LuggageSummary>         // Bag handling at each step
  │       └── <ComparisonOverlay>          // Highlights differences between 2 cards
  │
  ├── <RouteBuilder>                       // Drag-and-drop panel (slide-out or bottom panel)
  │   ├── <AvailableSegments>              // Draggable edge cards grouped by mode
  │   ├── <RouteCanvas>                    // Drop zone showing current custom route
  │   │   └── <SegmentSlot>               // Individual drop target
  │   └── <RouteValidator>                // Shows warnings (invalid connections, etc.)
  │
  ├── <RiskPanel>                          // Expandable panel showing risk breakdown
  │   ├── <RiskOverview>                   // Overall % with color indicator
  │   ├── <RiskByLeg>                      // Per-leg risk bars
  │   │   └── <LegRiskBar>               // Single leg with delay %, alternatives count
  │   └── <RiskComparison>                // Side-by-side risk for selected routes
  │
  └── <DetailDrawer>                       // Slide-out drawer for deep dive
      ├── <NodeDetail>                     // Station/airport info, connections, facilities
      ├── <EdgeDetail>                     // Carrier info, schedule, cost, reliability
      └── <RouteDetail>                    // Full route breakdown with all segments
```

---

## 3. Metro Map Design System

### 3.1 Visual Language (Beck-style)

The metro map is the hero view. It should follow Harry Beck's 1931 London Underground principles:

- **Geometry**: Lines at 0°, 45°, or 90° only. No curves, no diagonal angles other than 45°.
- **Topology over geography**: Node positions are schematic, not geographic. Spacing is even.
- **Interchange diamonds**: Where routes share a node, show a larger interchange marker.
- **Color coding**: Each route gets a distinct, bold color. Where routes share an edge, lines run parallel (bundled).

### 3.2 Route Colors

| Route | Color | Hex | Metaphor |
|-------|-------|-----|----------|
| A: Rome FCO + Train | Blue | #2E5FA1 | "The Reliable" — steady, trustworthy |
| B: Milan MXP + Train | Green | #1D8B5F | "The Alternative" — fresh option |
| C: Venice VCE + Train | Teal | #0E9AA7 | "The Scenic" — water city vibes |
| D: Naples NAP + Train | Amber | #D4881C | "The Long Way" — warm, southern |
| E: Direct to FLR | Red/Gray | #A0373F | "The Risky" — warning color |

### 3.3 Node Types

| Type | Shape | Size | Interaction |
|------|-------|------|-------------|
| Origin (JAX) | Filled circle | Large (24px) | Tooltip |
| Destination (SMN) | Filled diamond | Large (24px) | Tooltip |
| Hub interchange (ATL) | Double circle (ring) | Large (28px) | Click → show all connections |
| Airport node | Circle with tick mark | Medium (18px) | Click → show route options |
| Train station | Square with rounded corners | Medium (16px) | Click → show train schedule |
| Mode change | Diamond | Small (14px) | Indicates luggage/mode transition |

### 3.4 Edge Styles

| Mode | Line Style | Width |
|------|-----------|-------|
| Flight | Solid | 4px |
| High-speed train | Solid | 3px |
| Regional train/express | Dashed (4px dash) | 3px |
| Bus/taxi | Dotted | 2px |
| Walking | Fine dotted | 1px |

### 3.5 Interaction: Click a Node

When a user clicks a node (e.g., ATL):
1. Highlight all edges connected to that node
2. Show a radial popup listing:
   - All outbound edges from this node
   - Grouped by destination
   - Showing carrier, frequency, duration, cost range
3. User can click an edge to add it to a custom route (drag-and-drop mode)

### 3.6 Interaction: Drag-and-Drop Route Building

The route builder lets users create custom routes by:
1. Start with origin node (JAX)
2. See available outbound edges
3. Drag an edge to the route canvas (or click to add)
4. The next available node becomes the starting point
5. Continue until reaching destination (SMN)
6. Route validator checks: is this path connected? Are there impossible transitions?
7. Computed fields update live: total time, cost, risk score

### 3.7 Schematic Layout Algorithm

Transform geographic coordinates to Beck-style positions:

```
JAX ──────── ATL ──────┬── FCO ── TERMINI ── SMN
                       │
                       ├── MXP ── CENTRALE_MI ──┘
                       │                         │
                       ├── VCE ── MESTRE ────────┘
                       │
                       └── NAP ── CENTRALE_NA ───┘
                                                  
                            (FLR shown as dead-end spur)
```

The layout should:
- Place JAX on the far left, SMN on the far right
- ATL is the main interchange (all routes pass through)
- Italian airports fan out from ATL at 45° angles
- Train stations are horizontally aligned with their airports
- SMN appears once on the right, with all train routes converging on it
- FLR shown as a short dead-end spur with a warning indicator

---

## 4. Risk Model — Detailed Requirements

### 4.1 Per-Leg Risk Calculation

```typescript
interface LegRisk {
  edge_id: string;
  delay_probability: number;       // P(delay > 30min)
  miss_connection_probability: number; // P(miss next leg | delayed)
  recovery_probability: number;    // P(same-day alternative exists)
  effective_risk: number;          // delay × miss × (1 - recovery)
}
```

### 4.2 Factors That Increase Risk

| Factor | Weight | Reasoning |
|--------|--------|-----------|
| Fewer daily alternatives on leg | HIGH | If you miss it, when's the next one? |
| Short connection buffer (<90 min) | HIGH | Less room for delays |
| Cross-airline connection | MEDIUM | No automatic rebooking |
| Luggage re-check required | MEDIUM | Additional failure point |
| Small destination airport | MEDIUM | Fewer recovery routes |
| Evening departure (after 6 PM) | LOW | Fewer backup flights if delayed |
| Seasonal route | LOW | May not operate on all days |

### 4.3 Factors That Decrease Risk

| Factor | Weight | Reasoning |
|--------|--------|-----------|
| High-frequency route (>10/day) | HIGH | Miss one, take the next |
| Same-airline connection (protected) | HIGH | Airline rebooks you for free |
| Train connection (no booking required) | HIGH | Walk up, get on next one |
| Double-coverage (backup airline) | MEDIUM | Pre-purchased insurance |
| Hub airport with many routes | MEDIUM | More recovery options |

### 4.4 Route-Level Risk Aggregation

```
Route Risk = 1 - ∏(1 - LegRisk[i]) for each leg i

// With modifier for insurance strategies:
Adjusted Risk = Route Risk × (1 - insurance_coverage_factor)
```

For the JAX→ATL leg with Southwest backup:
- Base risk: 15% delay × 10% miss connection = 1.5%
- Southwest backup reduces effective miss probability by ~80%
- Adjusted leg risk: ~0.3%

### 4.5 Display Format

- **0–5%**: Green badge, "Very Low Risk"
- **5–10%**: Blue badge, "Low Risk"
- **10–20%**: Amber badge, "Moderate Risk"
- **20–35%**: Orange badge, "Elevated Risk"  
- **35%+**: Red badge, "High Risk"

Show as:
1. A single percentage number (prominent)
2. A color-coded circular gauge
3. An expandable breakdown by leg
4. A comparison mode showing two routes side-by-side

---

## 5. View Specifications

### 5.1 Metro Map View (Default)

- Full viewport canvas, pannable and zoomable
- All routes rendered simultaneously, color-coded
- Shared segments (JAX→ATL) shown as bundled parallel lines
- Route legend in bottom-left corner
- Click any node for connection popup
- Hover any edge for tooltip with carrier, time, cost
- Toggle routes on/off via legend checkboxes

### 5.2 Geographic Map View

- Real-world map (Leaflet or Mapbox)
- Route paths as great-circle arcs (flights) and polylines (trains)
- Same color coding as metro view
- Toggle-able route layers
- Node markers at actual lat/lng positions
- Useful for "is this actually closer?" spatial reasoning

### 5.3 Timeline View

- Horizontal bars showing time progression for each route
- X-axis: hours from departure (0h to ~22h)
- Y-axis: one row per route
- Segments colored by mode (blue=flight, green=train, gray=wait)
- Connection buffers shown as gaps between segments
- Hover shows exact times and details
- Visual makes it immediately obvious which route gets you there fastest

### 5.4 Comparison View ("Joni View")

- Side-by-side cards for 2 selected routes
- Clean, simple, non-technical
- Each card shows:
  - Route name and icon
  - Step-by-step journey (with mode icons)
  - Departure and arrival times
  - Total journey time
  - Risk score (big, clear, color-coded)
  - Cost total for 2 people
  - Luggage summary
  - "What if something goes wrong?" section
- Differences highlighted with subtle background color
- One card should be auto-selected as "Recommended" with a badge

---

## 6. Implementation Notes

### 6.1 Rendering

- Metro map: SVG for route lines/nodes, HTML overlay for labels/tooltips
- Geographic map: Leaflet with custom tile layer
- Timeline: HTML/CSS grid with SVG overlay for segments
- Comparison cards: Standard React components

### 6.2 Data Flow

1. Load JSON trip data on mount
2. Parse into typed entities (nodes, edges, routes)
3. Compute derived data (costs, times, risks)
4. Generate schematic layout coordinates
5. Render active view

### 6.3 Responsive Behavior

- Desktop: Full metro map with side panels
- Tablet: Metro map with bottom sheet for details
- Mobile: Default to comparison view, metro map in landscape only

### 6.4 Export

- Screenshot/PDF of comparison view (for sharing with Joni)
- JSON export of custom routes
- Shareable URL with selected routes encoded

---

## 7. Test Data

The `florence-trip-routes.json` file contains the complete dataset for the Jacksonville → Florence test case. It includes:
- 12 transit nodes (airports + train stations)
- 16 transit edges (flights + trains + buses)
- 5 pre-built routes with risk scores
- Backup strategy definition
- Cost and timing data

Use this as the seed data. The app architecture should support loading different trip JSON files for other destinations in the future.

---

## 8. Summary of Understanding

This app is a **personal trip planning tool with a metro-map-first visual paradigm**. The core insight is that multi-modal transit (flight + train) creates a network of possible paths, and the best way to evaluate them is NOT a list of itineraries but a **visual network map** where you can see shared segments, divergence points, and backup options at a glance.

The UK metro map style was chosen because it communicates network topology cleanly without geographic distortion noise. The interactive layer (click nodes to see alternatives, drag-and-drop to build routes) turns it from a visualization into a planning tool.

The risk model is critical because Justin's key concern isn't cost — it's **confidence that they'll get there without stress**. The rebooking risk percentage is the single most important number in the app, and it should be prominent, clear, and trustworthy.

The "Joni view" (comparison cards) exists because not everyone thinks in network maps. Some people want a clean, simple side-by-side that says "this option is simpler, safer, and costs about the same." Both views serve the same data; they just speak to different cognitive styles.
