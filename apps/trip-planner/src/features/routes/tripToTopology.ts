import type { Trip } from '@project/types';
import type { TopologyData } from '@project/maps';

// Hardcoded Beck-style schematic positions (grid units, scaled to SVG by schematicLayout).
// x=0 is Jacksonville (left), x=8 is Florence SMN (right).
// y=0 is top — lower y = higher on the map.
const SCHEMATIC_POSITIONS: Record<string, { x: number; y: number }> = {
  JAX:         { x: 0, y: 4 },
  ATL:         { x: 2, y: 4 },  // Hub — all routes pass through
  CDG:         { x: 3, y: 5 },  // Paris CDG: 45° diagonal below ATL — Route B via Euro hub
  FCO:         { x: 5, y: 4 },  // Rome: same horizontal line as JAX/ATL
  MXP:         { x: 5, y: 2 },  // Milan: 45° up from ATL
  VCE:         { x: 5, y: 1 },  // Venice: further up
  NAP:         { x: 5, y: 6 },  // Naples: 45° down from ATL
  FLR:         { x: 5, y: 5 },  // Florence Airport: 45° below ATL, horizontal from CDG
  TERMINI:     { x: 6, y: 4 },
  CENTRALE_MI: { x: 6, y: 2 },
  MESTRE:      { x: 6, y: 1 },
  CENTRALE_NA: { x: 6, y: 6 },
  SMN:         { x: 8, y: 4 },  // Florence SMN train station
  HOTEL:       { x: 9, y: 5 },  // Final destination: 45° diagonal from SMN, horizontal from FLR
};

export const tripToTopology = (trip: Trip): TopologyData => ({
  nodes: trip.nodes.map((n) => ({
    id: n.id,
    label: n.name ?? n.city,
    type: n.type,
    position: { x: n.lng, y: n.lat },
    schematicPosition: SCHEMATIC_POSITIONS[n.id],
    metadata: {
      country: n.country,
      hub: n.hub ?? false,
      city: n.city,
    },
  })),
  edges: trip.edges.map((e) => ({
    id: e.id,
    from: e.from,
    to: e.to,
    label: e.carrier ?? e.service,
    type: e.mode,
    metadata: {
      durationMin: e.durationMin,
      carrier: e.carrier,
      service: e.service,
      onTimePct: e.onTimePct,
      costRange: e.costRange,
      costRangeEur: e.costRangeEur,
    },
  })),
  layout: { algorithm: 'schematic' },
});
