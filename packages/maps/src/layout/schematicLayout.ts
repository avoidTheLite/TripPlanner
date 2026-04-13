// Beck-style schematic layout algorithm.
// Converts topology node positions (grid units) to SVG pixel coordinates.
// Lines snap to 0°, 45°, or 90° only.

import type { TopologyData, TopologyNode, Point, ComputedLayout, BoundingBox } from '../types.ts';

const VIZ_PADDING = 60;
const UNIT_SIZE = 100; // pixels per grid unit

export interface SchematicLayoutOptions {
  unitSize?: number;
  padding?: number;
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Compute scaled SVG positions for all nodes.
 * Nodes with schematicPosition use that; others fall back to geographic lat/lng scaled to grid.
 */
export const computeSchematicLayout = (
  data: TopologyData,
  options: SchematicLayoutOptions = {},
): ComputedLayout => {
  const unit = options.unitSize ?? UNIT_SIZE;
  const padding = options.padding ?? VIZ_PADDING;

  // Collect all schematic positions
  const rawPositions = new Map<string, Point>();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

  for (const node of data.nodes) {
    const pos = getNodeSchematicPosition(node);
    rawPositions.set(node.id, pos);
    if (pos.x < minX) minX = pos.x;
    if (pos.x > maxX) maxX = pos.x;
    if (pos.y < minY) minY = pos.y;
    if (pos.y > maxY) maxY = pos.y;
  }

  // Scale raw grid positions to pixel coordinates
  const nodePositions = new Map<string, Point>();
  for (const [id, raw] of rawPositions) {
    nodePositions.set(id, {
      x: (raw.x - minX) * unit + padding,
      y: (raw.y - minY) * unit + padding,
    });
  }

  const contentWidth = (maxX - minX) * unit;
  const contentHeight = (maxY - minY) * unit;
  const width = contentWidth + padding * 2;
  const height = contentHeight + padding * 2;

  const bounds: BoundingBox = { x: 0, y: 0, width, height };
  const viewBox = `0 0 ${width} ${height}`;

  return { nodePositions, bounds, viewBox };
};

/**
 * Get the schematic position for a node.
 * Prefers explicit schematicPosition; falls back to geographic lng/lat.
 */
const getNodeSchematicPosition = (node: TopologyNode): Point => {
  if (node.schematicPosition) return node.schematicPosition;
  if (node.position) {
    // Normalize geographic coords to a 0-10 grid (rough fallback)
    return {
      x: ((node.position.x + 180) / 360) * 10,
      y: ((90 - node.position.y) / 180) * 10,
    };
  }
  return { x: 0, y: 0 };
};

/**
 * Compute the polyline path for an edge given node positions.
 * Snaps intermediate waypoints to 45° angles for Beck aesthetic.
 */
export const computeEdgePath = (
  fromPos: Point,
  toPos: Point,
  bundleOffset: number = 0,
): string => {
  const dx = toPos.x - fromPos.x;
  const dy = toPos.y - fromPos.y;

  // Apply perpendicular offset for bundled parallel lines
  const length = Math.sqrt(dx * dx + dy * dy);
  const perpX = length > 0 ? (-dy / length) * bundleOffset : 0;
  const perpY = length > 0 ? (dx / length) * bundleOffset : 0;

  const fx = fromPos.x + perpX;
  const fy = fromPos.y + perpY;
  const tx = toPos.x + perpX;
  const ty = toPos.y + perpY;

  // If roughly horizontal or vertical, draw direct line
  const angle = Math.abs(Math.atan2(dy, dx) * (180 / Math.PI));
  if (angle < 10 || angle > 170 || (angle > 80 && angle < 100)) {
    return `M ${fx},${fy} L ${tx},${ty}`;
  }

  // Otherwise route through a 45° elbow
  const elbowX = fx + (dx > 0 ? Math.abs(dy) : -Math.abs(dy));
  return `M ${fx},${fy} L ${elbowX},${ty} L ${tx},${ty}`;
};

/**
 * Detect which edges are shared across multiple routes (for bundled rendering).
 * Returns a map of edgeId → array of routeIds that use it.
 */
export const computeEdgeRouteGroups = (
  routes: { id: string; segments: string[] }[],
): Map<string, string[]> => {
  const groups = new Map<string, string[]>();
  for (const route of routes) {
    for (const segId of route.segments) {
      const existing = groups.get(segId) ?? [];
      existing.push(route.id);
      groups.set(segId, existing);
    }
  }
  return groups;
};
