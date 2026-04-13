import React, { useMemo } from 'react';
import { useMap } from '@project/maps';
import { useTripStore } from '../../stores/useTripStore.ts';
import { useUIStore } from '../../stores/useUIStore.ts';
import { tripToTopology } from './tripToTopology.ts';
import { getRouteColor, routeColorToHsl } from './routeStyles.ts';
import { RouteLegend } from '../../components/RouteLegend.tsx';
import { computeEdgeRouteGroups } from '@project/maps';

export const MetroView = (): React.JSX.Element => {
  const trip = useTripStore((s) => s.trip);
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);
  const openDrawer = useUIStore((s) => s.openDrawer);

  const topology = useMemo(() => (trip ? tripToTopology(trip) : null), [trip]);

  const routeColors = useMemo(() => {
    if (!trip) return {};
    return Object.fromEntries(
      trip.routes.map((r) => [r.id, routeColorToHsl(getRouteColor(r.id))]),
    );
  }, [trip]);

  // Build edgeRouteMap: which edges belong to which routes
  const edgeRouteMap = useMemo(() => {
    if (!trip) return {};
    const groups = computeEdgeRouteGroups(
      trip.routes.map((r) => ({ id: r.id, segments: r.segments })),
    );
    const map: Record<string, string> = {};
    for (const [edgeId, routeIds] of groups) {
      // Assign to first active route for coloring (shared edges get first route's color)
      const active = routeIds.find((id) => selectedRoutes.includes(id)) ?? routeIds[0];
      if (active) map[edgeId] = active;
    }
    return map;
  }, [trip, selectedRoutes]);

  const { svg } = useMap(
    topology
      ? {
          data: topology,
          layout: { algorithm: 'schematic' },
          styles: {
            visibleRoutes: selectedRoutes,
            routeColors,
            edgeRouteMap,
          },
          interactions: {
            onNodeClick: (id) => openDrawer({ type: 'node', id }),
            onEdgeClick: (id) => openDrawer({ type: 'edge', id }),
          },
        }
      : {
          data: { nodes: [], edges: [] },
        },
  );

  if (!trip || !topology) {
    return (
      <div className="flex items-center justify-center h-[600px] text-gray-400">
        Loading trip data…
      </div>
    );
  }

  return (
    <div className="relative w-full bg-gray-50 dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
      {svg}
      <RouteLegend routes={trip.routes} />
    </div>
  );
};
