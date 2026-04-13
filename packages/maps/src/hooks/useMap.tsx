import React, { useMemo, useCallback, useRef } from 'react';
import type { MapRenderRequest, MapApi, Point } from '../types.ts';
import { computeSchematicLayout, computeEdgeRouteGroups } from '../layout/schematicLayout.ts';
import { MapCanvas } from '../components/MapCanvas.tsx';
import { MapNode } from '../components/MapNode.tsx';
import { MapEdge } from '../components/MapEdge.tsx';
import { MapLabel } from '../components/MapLabel.tsx';
import { MapTooltip } from '../components/MapTooltip.tsx';
import { useMapInteraction } from './useMapInteraction.ts';
import { BUNDLE_OFFSET } from '../styles/mapTokens.ts';

export interface MapRenderResult {
  svg: React.JSX.Element;
  api: MapApi;
  nodePositions: Map<string, Point>;
}

/**
 * Primary hook for consuming the map service.
 * Computes layout, builds the SVG tree, and returns the rendered element + imperative API.
 */
export const useMap = (request: MapRenderRequest): MapRenderResult => {
  const { data, styles, interactions } = request;
  const svgContainerRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(
    () => computeSchematicLayout(data),
    [data],
  );

  const edgeRouteGroups = useMemo(() => {
    const routeLike = data.nodes
      .map((n) => ({ id: n.id, segments: [] as string[] }))
      .slice(0, 0); // placeholder — filled from styles
    // Actually build from styles.edgeRouteMap if provided
    const groups = new Map<string, string[]>();
    if (styles?.edgeRouteMap) {
      for (const [edgeId, routeId] of Object.entries(styles.edgeRouteMap)) {
        const existing = groups.get(edgeId) ?? [];
        existing.push(routeId);
        groups.set(edgeId, existing);
      }
    }
    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styles?.edgeRouteMap]);

  const interaction = useMapInteraction(interactions);

  // Imperative API
  const api: MapApi = {
    zoomTo: useCallback((_nodeId: string) => {
      // Future: pan/zoom the SVG viewBox to center on a node
    }, []),
    highlight: useCallback((_featureIds: string[]) => {
      // Future: programmatically highlight nodes/edges
    }, []),
    resetView: useCallback(() => {
      // Future: reset pan/zoom to initial state
    }, []),
  };

  const visibleRoutes = styles?.visibleRoutes;
  const routeColors = styles?.routeColors ?? {};

  // Determine which edges are active (belong to a visible route, or all if no filter)
  const isEdgeActive = (edgeId: string): boolean => {
    if (!visibleRoutes) return true;
    const routeIds = edgeRouteGroups.get(edgeId);
    if (!routeIds) return true;
    return routeIds.some((rid) => visibleRoutes.includes(rid));
  };

  const getEdgeColor = (edgeId: string): string => {
    const routeIds = edgeRouteGroups.get(edgeId);
    if (routeIds && routeIds.length === 1) {
      return routeColors[routeIds[0]] ?? 'hsl(215, 16%, 47%)';
    }
    // Shared edge: use first active route's color
    if (routeIds && visibleRoutes) {
      const active = routeIds.find((rid) => visibleRoutes.includes(rid));
      if (active) return routeColors[active] ?? 'hsl(215, 16%, 47%)';
    }
    return 'hsl(215, 16%, 47%)';
  };

  const getBundleOffset = (edgeId: string, routeIndex: number): number => {
    const routeIds = edgeRouteGroups.get(edgeId);
    if (!routeIds || routeIds.length <= 1) return 0;
    // Center the bundle: offset = (index - (count-1)/2) * BUNDLE_OFFSET
    return (routeIndex - (routeIds.length - 1) / 2) * BUNDLE_OFFSET;
  };

  // Build edge color/offset data per route
  const edgeRenderData = useMemo(() => {
    const result = new Map<string, { color: string; offset: number }[]>();
    for (const edge of data.edges) {
      const routeIds = edgeRouteGroups.get(edge.id) ?? [];
      if (routeIds.length === 0) {
        result.set(edge.id, [{ color: getEdgeColor(edge.id), offset: 0 }]);
      } else {
        result.set(
          edge.id,
          routeIds.map((_, i) => ({
            color: getEdgeColor(edge.id),
            offset: getBundleOffset(edge.id, i),
          })),
        );
      }
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.edges, edgeRouteGroups, routeColors, visibleRoutes]);

  // Get tooltip content for the hovered edge
  const hoveredEdge = interaction.hoveredEdgeId
    ? data.edges.find((e) => e.id === interaction.hoveredEdgeId)
    : null;

  const tooltipContent = hoveredEdge ? (
    <div>
      <div className="font-semibold text-gray-900 dark:text-gray-100">
        {hoveredEdge.label ?? hoveredEdge.type}
      </div>
      <div className="text-xs text-gray-500 mt-0.5">
        {hoveredEdge.metadata?.durationMin != null && (
          <span>{Math.round(Number(hoveredEdge.metadata.durationMin) / 60 * 10) / 10}h</span>
        )}
      </div>
    </div>
  ) : null;

  const svg = (
    <div
      ref={svgContainerRef}
      className="relative w-full"
      onMouseMove={interaction.handleMouseMove}
    >
      <MapCanvas viewBox={layout.viewBox} bounds={layout.bounds}>
        {/* Edges — rendered first (behind nodes) */}
        <g className="edges">
          {data.edges.map((edge) => {
            const fromPos = layout.nodePositions.get(edge.from);
            const toPos = layout.nodePositions.get(edge.to);
            if (!fromPos || !toPos) return null;

            const renders = edgeRenderData.get(edge.id) ?? [
              { color: 'hsl(215, 16%, 47%)', offset: 0 },
            ];

            return renders.map((r, i) => (
              <MapEdge
                key={`${edge.id}-${i}`}
                edge={edge}
                fromPos={fromPos}
                toPos={toPos}
                color={r.color}
                bundleOffset={r.offset}
                isHovered={interaction.hoveredEdgeId === edge.id}
                isActive={isEdgeActive(edge.id)}
                onHover={interaction.handleEdgeHover}
                onClick={interaction.handleEdgeClick}
              />
            ));
          })}
        </g>

        {/* Nodes */}
        <g className="nodes">
          {data.nodes.map((node) => {
            const pos = layout.nodePositions.get(node.id);
            if (!pos) return null;
            const nodeStyle = styles?.nodeStyles?.[node.id];
            const isOrigin = node.id === data.nodes[0]?.id;
            const isDestination = node.id === data.nodes[data.nodes.length - 1]?.id;

            return (
              <MapNode
                key={node.id}
                node={node}
                position={pos}
                style={nodeStyle}
                isHovered={interaction.hoveredNodeId === node.id}
                isOrigin={isOrigin}
                isDestination={isDestination}
                onClick={interaction.handleNodeClick}
                onHover={interaction.handleNodeHover}
              />
            );
          })}
        </g>

        {/* Labels — rendered last (on top) */}
        <g className="labels" aria-hidden="true">
          {data.nodes.map((node) => {
            const pos = layout.nodePositions.get(node.id);
            if (!pos) return null;
            return (
              <MapLabel
                key={`label-${node.id}`}
                text={node.id}
                position={pos}
                offset={{ x: 0, y: -16 }}
              />
            );
          })}
        </g>
      </MapCanvas>

      {/* Tooltip outside SVG, positioned absolutely */}
      <MapTooltip
        visible={!!interaction.hoveredEdgeId}
        position={interaction.mousePos}
      >
        {tooltipContent}
      </MapTooltip>
    </div>
  );

  return { svg, api, nodePositions: layout.nodePositions };
};
