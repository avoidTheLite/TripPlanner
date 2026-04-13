// Zod schemas for runtime validation of trip data after camelcase-keys transform.
// These schemas validate the camelCase shape produced by loadTrip.ts.

import { z } from 'zod';

export const TransitNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['airport', 'train_station', 'bus_station', 'hotel']),
  city: z.string(),
  country: z.string(),
  name: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  hub: z.boolean().optional(),
  timezone: z.string().optional(),
});

export const TransitEdgeSchema = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  mode: z.enum(['flight', 'train', 'bus', 'taxi', 'walk']),
  carrier: z.string().optional(),
  carrierCode: z.string().optional(),
  service: z.string().optional(),
  flightNumber: z.string().optional(),
  durationMin: z.number(),
  distanceMiles: z.number().optional(),
  distanceKm: z.number().optional(),
  frequencyDaily: z.number().optional(),
  frequencyWeekly: z.number().optional(),
  frequencyMin: z.number().optional(),
  scheduledDeparture: z.string().optional(),
  scheduledArrival: z.string().optional(),
  departureTz: z.string().optional(),
  arrivalTz: z.string().optional(),
  operatessSunday: z.boolean().optional(),
  operatingHours: z.record(z.string()).optional(),
  departureWindow: z.object({ earliest: z.string(), latest: z.string() }).optional(),
  onTimePct: z.number().optional(),
  delayAvgMin: z.number().optional(),
  costRange: z.object({ min: z.number(), max: z.number(), currency: z.string() }).optional(),
  costRangeEur: z.object({ min: z.number(), max: z.number() }).optional(),
  costEur: z.number().optional(),
  aircraft: z.string().optional(),
  classes: z.array(z.string()).optional(),
  wifi: z.boolean().optional(),
  power: z.boolean().optional(),
  cafeCar: z.boolean().optional(),
  luggage: z
    .object({
      free: z.boolean().optional(),
      noLimit: z.boolean().optional(),
      checkedFree: z.number().optional(),
      checkedCost: z.number().optional(),
      carryOn: z.boolean().optional(),
      carryOnCost: z.number().optional(),
      racks: z.boolean().optional(),
    })
    .optional(),
  seasonal: z.boolean().optional(),
  seasonStart: z.string().optional(),
  seasonEnd: z.string().optional(),
  recommended: z.boolean().optional(),
  bookableAsConnection: z.boolean().optional(),
  cancellationPolicy: z.string().optional(),
  backupPriority: z.number().optional(),
  notes: z.string().optional(),
});

export const RiskFactorsSchema = z.object({
  legDelayProbability: z.array(z.number()),
  connectionBufferMin: z.array(z.number().nullable()),
  sameDayAlternatives: z.array(z.number()),
  luggageTransfers: z.number(),
  protectedTicket: z.boolean(),
});

export const RouteSchema = z.object({
  id: z.string(),
  name: z.string(),
  label: z.string(),
  priority: z.number(),
  segments: z.array(z.string()).optional().default([]),
  totalLegs: z.number().optional(),
  flights: z.number().optional(),
  trains: z.number().optional(),
  totalDurationEstimateMin: z.number().optional(),
  rebookingRiskPct: z.number(),
  riskFactors: RiskFactorsSchema.optional(),
});

export const TripSchema = z.object({
  trip: z.object({
    id: z.string(),
    travelers: z.number(),
    origin: z.object({
      city: z.string(),
      code: z.string(),
      lat: z.number(),
      lng: z.number(),
    }),
    destination: z.object({
      city: z.string(),
      code: z.string(),
      type: z.string(),
      name: z.string(),
      lat: z.number(),
      lng: z.number(),
    }),
    departureDate: z.string(),
  }),
  nodes: z.array(TransitNodeSchema),
  edges: z.array(TransitEdgeSchema),
  routes: z.array(RouteSchema),
});

export type TripRaw = z.infer<typeof TripSchema>;
