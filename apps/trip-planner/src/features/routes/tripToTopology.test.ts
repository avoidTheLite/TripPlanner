import { describe, it, expect } from 'vitest';
import { tripToTopology } from './tripToTopology.ts';
import { florenceTripData } from '../../data/loadTrip.ts';
import type { Trip } from '@project/types';

const minimalTrip: Trip = {
  id: 'test',
  travelers: 2,
  origin: { city: 'Jacksonville', code: 'JAX', lat: 30.49, lng: -81.69 },
  destination: { city: 'Florence', code: 'SMN', type: 'train_station', name: 'SMN', lat: 43.78, lng: 11.25 },
  departureDate: '2026-05-03',
  nodes: [
    { id: 'JAX', type: 'airport', city: 'Jacksonville', country: 'US', lat: 30.49, lng: -81.69 },
    { id: 'SMN', type: 'train_station', city: 'Florence', country: 'IT', lat: 43.78, lng: 11.25 },
  ],
  edges: [
    {
      id: 'jax-smn',
      from: 'JAX',
      to: 'SMN',
      mode: 'flight',
      durationMin: 600,
      carrier: 'TestAir',
    },
  ],
  routes: [],
};

describe('tripToTopology', () => {
  it('produces the correct number of nodes and edges', () => {
    const topology = tripToTopology(minimalTrip);
    expect(topology.nodes).toHaveLength(2);
    expect(topology.edges).toHaveLength(1);
  });

  it('sets schematic positions for known node IDs', () => {
    const topology = tripToTopology(minimalTrip);
    const jax = topology.nodes.find((n) => n.id === 'JAX');
    const smn = topology.nodes.find((n) => n.id === 'SMN');
    expect(jax?.schematicPosition).toEqual({ x: 0, y: 4 });
    expect(smn?.schematicPosition).toEqual({ x: 8, y: 4 });
  });

  it('preserves geographic position from lat/lng', () => {
    const topology = tripToTopology(minimalTrip);
    const jax = topology.nodes.find((n) => n.id === 'JAX');
    expect(jax?.position).toEqual({ x: -81.69, y: 30.49 });
  });

  it('maps edge mode and metadata correctly', () => {
    const topology = tripToTopology(minimalTrip);
    const edge = topology.edges[0];
    expect(edge?.type).toBe('flight');
    expect(edge?.metadata?.durationMin).toBe(600);
    expect(edge?.metadata?.carrier).toBe('TestAir');
  });

  it('uses layout algorithm schematic', () => {
    const topology = tripToTopology(minimalTrip);
    expect(topology.layout?.algorithm).toBe('schematic');
  });
});

describe('Route B — Direct to Florence FLR (real trip data)', () => {
  it('has 3 flight segments connecting exactly 4 unique nodes', () => {
    const routeB = florenceTripData.routes.find((r) => r.id === 'route-b-flr');
    expect(routeB).toBeDefined();
    expect(routeB?.segments?.length).toBeGreaterThan(0);

    const flightSegments = (routeB?.segments ?? [])
      .map((id) => florenceTripData.edges.find((e) => e.id === id))
      .filter((e): e is NonNullable<typeof e> => e?.mode === 'flight');

    expect(flightSegments).toHaveLength(3);

    const nodeIds = new Set<string>();
    for (const edge of flightSegments) {
      nodeIds.add(edge.from);
      nodeIds.add(edge.to);
    }
    expect(nodeIds.size).toBe(4);
    expect([...nodeIds]).toEqual(expect.arrayContaining(['JAX', 'ATL', 'CDG', 'FLR']));
  });

  it('each flight node in route B has a schematic position', () => {
    const routeB = florenceTripData.routes.find((r) => r.id === 'route-b-flr')!;
    const topology = tripToTopology(florenceTripData);

    const flightNodeIds = ['JAX', 'ATL', 'CDG', 'FLR'];
    for (const id of flightNodeIds) {
      const node = topology.nodes.find((n) => n.id === id);
      expect(node?.schematicPosition, `${id} should have a schematic position`).toBeDefined();
    }
  });

  it('ends with a taxi segment to the hotel', () => {
    const routeB = florenceTripData.routes.find((r) => r.id === 'route-b-flr')!;
    const lastSegId = routeB.segments?.[routeB.segments.length - 1];
    const lastEdge = florenceTripData.edges.find((e) => e.id === lastSegId);

    expect(lastEdge?.mode).toBe('taxi');
    expect(lastEdge?.to).toBe('HOTEL');
  });
});
