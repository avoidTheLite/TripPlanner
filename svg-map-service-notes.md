# SVG Map Service — Architecture Notes

> Working notes on extracting a generic SVG map rendering service from
> domain-specific implementations. Informed by the Risk game board
> experience where country components were embedded directly in SVG.

---

## The Core Insight

In the Risk game implementation, each country was a React component that
rendered a `<path>` inside a shared `<svg>`. The country boundaries, fill
colors, troop counts, and click handlers were all coupled to the game domain.

The realization: **the SVG rendering is domain-agnostic**. What varies between
a Risk board, a trip planner metro map, and a maple syrup supply chain
visualization is the **data**, not the rendering pipeline. All three need:

1. A set of **geographic or topological shapes** (country boundaries, station
   positions, facility locations)
2. A set of **visual properties** applied to those shapes (colors, labels,
   states)
3. A set of **interactions** bound to those shapes (click, hover, drag)

The map service extracts this pipeline into a reusable package.

---

## Structured Data as Input

### The Problem with Inline Geometry

In the Risk game, country paths were hardcoded:

```tsx
// ✗ What was built — geometry embedded in component
const Brazil = ({ troops, owner, onClick }: CountryProps) => (
  <path
    d="M234.5,312.3 L245.1,318.7 L252.3,325.1..."  // hundreds of coordinates
    fill={ownerColors[owner]}
    onClick={onClick}
  />
);
```

This means:
- Country shapes can't be reused outside the Risk game
- Adding a new map requires creating new components from scratch
- The geometry data isn't queryable, filterable, or transformable
- Testing the rendering logic requires mounting React components

### The Solution: Structured Data Files

Extract geometry into structured data that the renderer consumes:

```jsonc
// data/world-countries.geo.json (GeoJSON standard)
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "properties": {
        "id": "BRA",
        "name": "Brazil",
        "continent": "South America",
        "neighbors": ["ARG", "URY", "PRY", "BOL", "PER", "COL", "VEN", "GUY", "SUR", "GUF"]
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[...]], [[...]]]
      }
    }
  ]
}
```

Now the renderer is generic:

```tsx
// ✓ What should be built — data-driven rendering
const MapRegion = ({ feature, style, onInteract }: MapRegionProps) => (
  <path
    d={geoPath(feature.geometry)}
    fill={style.fill}
    stroke={style.stroke}
    onClick={() => onInteract?.(feature.properties.id)}
  />
);
```

---

## Data Source Requirements

### Geographic Data (Real-World Maps)

For maps that represent real geography (country borders, city positions,
transit routes on a real map):

**Source of truth**: GeoJSON files following the RFC 7946 specification.

Required properties per feature:
- `id` — unique identifier (ISO 3166-1 alpha-3 for countries)
- `name` — display name
- `geometry` — GeoJSON geometry object (Polygon, MultiPolygon, Point, LineString)

Optional properties (domain-specific, added as needed):
- `neighbors` — adjacency list (for Risk-style games)
- `continent` / `region` — grouping
- `centroid` — pre-computed center point for label placement
- `area_km2` — for size-based scaling

**Resolution considerations**: GeoJSON files range from ~100KB (simplified,
110m resolution) to ~50MB (detailed, 10m resolution). The map service should
support multiple resolution levels and load the appropriate one based on
zoom level.

**Sources for country boundary data**:
- Natural Earth (public domain): naturalearthdata.com
- TopoJSON world-atlas (pre-built): npmjs.com/package/world-atlas
- Country-specific subdivisions: GADM database

### Topological Data (Schematic Maps)

For maps that represent network topology rather than geography (metro maps,
route diagrams, circuit diagrams):

**Source of truth**: A custom JSON schema defining nodes and edges.

```typescript
interface TopologyData {
  nodes: {
    id: string;
    label: string;
    type: string;           // determines shape
    position?: Point;       // geographic (optional)
    schematicPosition?: Point; // Beck-style override
    metadata?: Record<string, unknown>;
  }[];
  edges: {
    id: string;
    from: string;
    to: string;
    label?: string;
    type: string;           // determines line style
    weight?: number;        // for layout algorithms
    metadata?: Record<string, unknown>;
  }[];
  layout?: {
    algorithm: 'geographic' | 'schematic' | 'force' | 'hierarchical';
    constraints?: LayoutConstraint[];
  };
}
```

The topology schema is domain-agnostic. The trip planner puts flights and
trains in it. The Risk game puts countries and borders in it. A supply chain
tool puts warehouses and shipping lanes in it.

---

## Map Service Package Structure

```
packages/
  maps/                          # @project/maps
    src/
      types.ts                   # MapData, Feature, RenderConfig, InteractionConfig
      
      data/
        loaders.ts               # GeoJSON loader, TopoJSON loader, topology loader
        projections.ts           # Geographic projections (Mercator, Albers, etc.)
        schematicLayout.ts       # Beck-style layout algorithm
        forceLayout.ts           # Force-directed layout (D3-force)
        
      components/
        MapCanvas.tsx            # Root <svg> container with viewBox, defs, pan/zoom
        MapRegion.tsx            # Renders a geographic region (country, state)
        MapNode.tsx              # Renders a point node (station, city, facility)
        MapEdge.tsx              # Renders a connection line (route, border, flow)
        MapLabel.tsx             # Renders a positioned text label
        MapLegend.tsx            # Color/symbol legend
        MapTooltip.tsx           # Hover tooltip (positioned outside SVG)
        
      hooks/
        useMapInteraction.ts     # Pan, zoom, click, hover state management
        useMapLayout.ts          # Computes layout from data + algorithm choice
        useMapViewport.ts        # Responsive viewBox management
        
      renderers/
        geoRenderer.ts           # GeoJSON → SVG path data pipeline
        topoRenderer.ts          # TopoJSON → SVG path data pipeline
        schematicRenderer.ts     # Topology → Beck-style SVG layout pipeline
        
      styles/
        mapTokens.ts             # Default color palettes, line styles, node sizes
```

### Key Interfaces

```typescript
// What the map service receives from a consumer
interface MapRenderRequest {
  data: GeoJSONFeatureCollection | TopologyData;
  projection?: ProjectionConfig;          // for geographic maps
  layout?: LayoutConfig;                  // for schematic maps
  styles: StyleConfig;                    // colors, line widths, node sizes
  interactions?: InteractionConfig;       // click handlers, hover behavior
  viewport?: ViewportConfig;              // initial zoom, center, responsive rules
}

// What the map service provides to consumers
interface MapRenderResult {
  svg: React.JSX.Element;                 // The rendered map
  bounds: BoundingBox;                    // Computed content bounds
  nodePositions: Map<string, Point>;      // For external overlay positioning
  api: {
    zoomTo: (nodeId: string) => void;
    highlight: (featureIds: string[]) => void;
    resetView: () => void;
  };
}
```

---

## Consumer Examples

### Trip Planner (Route Comparison)

```tsx
import { useMap } from '@project/maps';
import tripData from '../data/florence-trip-routes.json';

const TripMapView = (): React.JSX.Element => {
  const topology = convertTripToTopology(tripData);  // domain → generic
  
  const { svg, api } = useMap({
    data: topology,
    layout: { algorithm: 'schematic' },
    styles: routeColorConfig,
    interactions: {
      onNodeClick: (id) => openConnectionPanel(id),
      onEdgeHover: (id) => showEdgeTooltip(id),
    },
  });

  return <div className="relative w-full h-[600px]">{svg}</div>;
};
```

### Risk Game (Territory Map)

```tsx
import { useMap } from '@project/maps';
import worldGeo from '../data/risk-territories.geo.json';

const RiskBoard = (): React.JSX.Element => {
  const styles = computeOwnerStyles(gameState); // domain → generic styles
  
  const { svg, api } = useMap({
    data: worldGeo,
    projection: { type: 'mercator', center: [0, 30], scale: 150 },
    styles,
    interactions: {
      onRegionClick: (id) => selectTerritory(id),
    },
  });

  return <div className="relative w-full aspect-[16/9]">{svg}</div>;
};
```

### Maple Syrup Supply Chain (Flow Map)

```tsx
import { useMap } from '@project/maps';

const SupplyChainMap = (): React.JSX.Element => {
  const topology = buildSupplyTopology(facilities, routes);
  
  const { svg } = useMap({
    data: topology,
    layout: { algorithm: 'geographic' },
    styles: flowVolumeStyles,
    interactions: {
      onNodeClick: (id) => showFacilityDetail(id),
      onEdgeClick: (id) => showRouteMetrics(id),
    },
  });

  return <div className="relative w-full h-[500px]">{svg}</div>;
};
```

---

## Open Questions

1. **D3 dependency**: The map service will likely need D3's geo projection
   and path generation modules (`d3-geo`, `d3-shape`). These are tree-
   shakeable. Is a D3 dependency acceptable, or should projections be
   implemented from scratch?

2. **Canvas fallback**: For very large maps (1000+ regions), SVG performance
   degrades. Should the map service support a Canvas rendering mode for
   performance-critical cases, or is SVG-only acceptable for v1?

3. **Server-side rendering**: Should the map service support generating SVG
   strings on the server (for PDF export, email embedding)? This would
   require the rendering pipeline to work without React DOM.

4. **Tile maps**: For the geographic view, should the service integrate with
   tile-based map providers (Mapbox, Leaflet) or render everything as pure
   SVG? Tile maps provide better zoom/pan at city scale; pure SVG is simpler
   and has no external dependencies.

5. **Monorepo namespace**: The current monorepo uses `@battleship/*`. The map
   service could be `@battleship/maps` (keeps it in the existing namespace)
   or `@maps/core` (anticipates extraction to a standalone package). The
   trip planner would be `@battleship/trip-planner` or `@routeplanner/app`.
   This is a naming decision that affects import paths throughout.

---

## Data Source Priorities

For the map service to be genuinely useful, the data layer matters more than
the rendering layer. A beautiful renderer with bad data produces bad maps.
Priority order for data investment:

1. **Transit node coordinates** — accurate lat/lng for airports and train
   stations. OpenStreetMap's Overpass API is the best free source.

2. **Transit edge routing** — accurate paths between nodes. For flights,
   great-circle arcs. For trains, the actual rail line geometry (available
   from OpenStreetMap rail data). For schematic maps, this is computed by
   the layout algorithm.

3. **Country/region boundaries** — Natural Earth at 110m resolution for
   overview maps, 50m for detail. Pre-simplified and served as TopoJSON
   for smaller file sizes.

4. **Schedule and frequency data** — how often services run. This is the
   most volatile data and should be stored separately from geometry, updated
   independently, and validated with Zod schemas at load time.
