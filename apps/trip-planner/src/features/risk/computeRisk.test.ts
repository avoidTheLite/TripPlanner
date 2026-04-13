import { describe, it, expect } from 'vitest';
import {
  computeLegRisk,
  computeRouteRisk,
  computeAdjustedRisk,
  computeRouteCost,
  computeRouteDuration,
} from './computeRisk.ts';
import type { TransitEdge, Route } from '@project/types';

const makeEdge = (overrides: Partial<TransitEdge> = {}): TransitEdge => ({
  id: 'test-edge',
  from: 'A',
  to: 'B',
  mode: 'flight',
  durationMin: 90,
  onTimePct: 85,
  ...overrides,
});

describe('computeLegRisk', () => {
  it('returns 0 when there is no connection buffer (final leg)', () => {
    const edge = makeEdge({ onTimePct: 85 });
    expect(computeLegRisk(edge, null, 5)).toBe(0);
  });

  it('returns higher risk for short connection buffer', () => {
    const edge = makeEdge({ onTimePct: 80 });
    const shortBuffer = computeLegRisk(edge, 30, 5);
    const longBuffer = computeLegRisk(edge, 120, 5);
    expect(shortBuffer).toBeGreaterThan(longBuffer);
  });

  it('returns lower risk with more same-day alternatives', () => {
    const edge = makeEdge({ onTimePct: 80 });
    const fewAlt = computeLegRisk(edge, 60, 1);
    const manyAlt = computeLegRisk(edge, 60, 10);
    expect(fewAlt).toBeGreaterThan(manyAlt);
  });

  it('defaults to 80% on-time when onTimePct is missing', () => {
    const edgeWithout = makeEdge({ onTimePct: undefined });
    const edgeWith = makeEdge({ onTimePct: 80 });
    expect(computeLegRisk(edgeWithout, 60, 5)).toBeCloseTo(
      computeLegRisk(edgeWith, 60, 5),
      5,
    );
  });
});

describe('computeRouteRisk', () => {
  it('falls back to rebookingRiskPct when riskFactors are absent', () => {
    const route: Route = {
      id: 'r1',
      name: 'Test',
      label: 'Test',
      priority: 1,
      segments: [],
      rebookingRiskPct: 28,
    };
    expect(computeRouteRisk(route, [])).toBe(0.28);
  });

  it('aggregates leg risks correctly for 2 legs', () => {
    const edges = [makeEdge({ id: 'a', onTimePct: 100 }), makeEdge({ id: 'b', onTimePct: 100 })];
    const route: Route = {
      id: 'r1',
      name: 'Test',
      label: 'Test',
      priority: 1,
      segments: ['a', 'b'],
      rebookingRiskPct: 0,
      riskFactors: {
        legDelayProbability: [0, 0],
        connectionBufferMin: [60, null],
        sameDayAlternatives: [5, 5],
        luggageTransfers: 0,
        protectedTicket: true,
      },
    };
    // 100% on-time = 0 delay probability = 0 risk
    expect(computeRouteRisk(route, edges)).toBe(0);
  });
});

describe('computeAdjustedRisk', () => {
  it('reduces risk by 80% when backup coverage exists', () => {
    expect(computeAdjustedRisk(0.1, true)).toBeCloseTo(0.02);
  });

  it('returns base risk unchanged without coverage', () => {
    expect(computeAdjustedRisk(0.1, false)).toBe(0.1);
  });
});

describe('computeRouteCost', () => {
  it('sums costRange across segments for n travelers', () => {
    const edges = [
      makeEdge({ id: 'a', costRange: { min: 100, max: 200, currency: 'USD' } }),
      makeEdge({ id: 'b', costRange: { min: 50, max: 100, currency: 'USD' } }),
    ];
    const route: Route = {
      id: 'r1',
      name: 'Test',
      label: '',
      priority: 1,
      segments: ['a', 'b'],
      rebookingRiskPct: 0,
    };
    const result = computeRouteCost(route, edges, 2);
    expect(result.min).toBe(300); // (100 + 50) * 2
    expect(result.max).toBe(600); // (200 + 100) * 2
  });
});

describe('computeRouteDuration', () => {
  it('sums durations across segments', () => {
    const edges = [makeEdge({ id: 'a', durationMin: 75 }), makeEdge({ id: 'b', durationMin: 32 })];
    const route: Route = {
      id: 'r1',
      name: 'Test',
      label: '',
      priority: 1,
      segments: ['a', 'b'],
      rebookingRiskPct: 0,
    };
    expect(computeRouteDuration(route, edges)).toBe(107);
  });
});
