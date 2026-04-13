import { create } from 'zustand';
import type { Trip } from '@project/types';
import type { ComputedRouteMetrics } from '../types.ts';
import { computeRouteMetrics } from '../features/risk/computeRisk.ts';

interface TripState {
  trip: Trip | null;
  computedMetrics: ComputedRouteMetrics[];
  loadTrip: (trip: Trip) => void;
}

const computeAllMetrics = (trip: Trip): ComputedRouteMetrics[] =>
  trip.routes.map((route) =>
    computeRouteMetrics(
      route,
      trip.edges,
      trip.travelers,
      /* hasBackupCoverage — all routes share the JAX→ATL Southwest backup */ true,
    ),
  );

export const useTripStore = create<TripState>((set) => ({
  trip: null,
  computedMetrics: [],
  loadTrip: (trip) =>
    set({
      trip,
      computedMetrics: computeAllMetrics(trip),
    }),
}));
