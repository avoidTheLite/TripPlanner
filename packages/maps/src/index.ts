export type {
  Point,
  TopologyNode,
  TopologyEdge,
  TopologyData,
  LayoutConfig,
  StyleConfig,
  NodeStyle,
  EdgeStyle,
  InteractionConfig,
  ViewportConfig,
  MapRenderRequest,
  BoundingBox,
  MapApi,
  ComputedLayout,
} from './types.ts';

export { useMap } from './hooks/useMap.tsx';
export type { MapRenderResult } from './hooks/useMap.tsx';

export { computeSchematicLayout, computeEdgePath, computeEdgeRouteGroups } from './layout/schematicLayout.ts';
