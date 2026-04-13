import camelcaseKeys from 'camelcase-keys';
import { TripSchema } from '@project/types';
import type { Trip } from '@project/types';
import rawData from './florence-trip-routes.json' with { type: 'json' };

// Convert snake_case JSON keys to camelCase before Zod validation.
// This is the only place the raw JSON shape is touched.
const camelized = camelcaseKeys(rawData as Record<string, unknown>, { deep: true });
const parsed = TripSchema.safeParse(camelized);

if (!parsed.success) {
  console.error('Trip data validation failed:', parsed.error.format());
  throw new Error('Invalid trip data — check console for details');
}

const raw = parsed.data;

// Flatten into the Trip domain type used by the app.
export const florenceTripData: Trip = {
  id: raw.trip.id,
  travelers: raw.trip.travelers,
  origin: raw.trip.origin,
  destination: raw.trip.destination,
  departureDate: raw.trip.departureDate,
  nodes: raw.nodes,
  edges: raw.edges,
  routes: raw.routes,
};
