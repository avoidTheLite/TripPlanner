import { describe, it, expect } from 'vitest';
import { tripToTopology } from './tripToTopology.ts';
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
