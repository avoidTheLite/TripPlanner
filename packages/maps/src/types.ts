// Map service domain-agnostic types.
// The trip planner converts Trip → TopologyData; the map service only sees this shape.

export interface Point {
  x: number;
  y: number;
}

export interface TopologyNode {
  id: string;
  label: string;
  type: string;
  position?: Point;           // Geographic coordinates (lng, lat)
  schematicPosition?: Point;  // Beck-style schematic override
  metadata?: Record<string, unknown>;
}

export interface TopologyEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  type: string;   // 'flight' | 'train' | 'bus' | 'taxi' | 'walk'
  weight?: number;
  metadata?: Record<string, unknown>;
}

export interface LayoutConfig {
  algorithm: 'geographic' | 'schematic' | 'force' | 'hierarchical';
  constraints?: LayoutConstraint[];
}

export interface LayoutConstraint {
  type: 'fixed' | 'aligned';
  nodeIds: string[];
  axis?: 'x' | 'y';
  value?: number;
}

export interface TopologyData {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  layout?: LayoutConfig;
}

export interface StyleConfig {
  /** Per-entity style overrides. Key = routeId or nodeType or edgeType. */
  nodeStyles?: Record<string, NodeStyle>;
  edgeStyles?: Record<string, EdgeStyle>;
  /** Which route IDs to render (undefined = render all) */
  visibleRoutes?: string[];
  /** Map from edgeId → routeId (for coloring edges by route) */
  edgeRouteMap?: Record<string, string>;
  /** Map from routeId → color hex or hsl string */
  routeColors?: Record<string, string>;
}

export interface NodeStyle {
  fill?: string;
  stroke?: string;
  size?: number;
  shape?: 'circle' | 'diamond' | 'square' | 'double-circle';
}

export interface EdgeStyle {
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

export interface InteractionConfig {
  onNodeClick?: (nodeId: string) => void;
  onNodeHover?: (nodeId: string | null) => void;
  onEdgeClick?: (edgeId: string) => void;
  onEdgeHover?: (edgeId: string | null) => void;
}

export interface ViewportConfig {
  initialZoom?: number;
  center?: Point;
  minZoom?: number;
  maxZoom?: number;
}

export interface MapRenderRequest {
  data: TopologyData;
  layout?: LayoutConfig;
  styles?: StyleConfig;
  interactions?: InteractionConfig;
  viewport?: ViewportConfig;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapApi {
  zoomTo: (nodeId: string) => void;
  highlight: (featureIds: string[]) => void;
  resetView: () => void;
}

export interface ComputedLayout {
  nodePositions: Map<string, Point>;
  bounds: BoundingBox;
  viewBox: string;
}
