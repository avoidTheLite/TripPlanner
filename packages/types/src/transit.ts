// Domain types for multi-modal transit data.
// Field names are camelCase (TypeScript convention). The JSON data file uses
// snake_case; camelcase-keys in loadTrip.ts converts keys before Zod parsing.

export interface TransitNode {
  id: string;
  type: 'airport' | 'train_station' | 'bus_station' | 'hotel';
  city: string;
  country: string;
  name?: string;
  lat: number;
  lng: number;
  hub?: boolean;
  timezone?: string;
}

export interface TransitEdge {
  id: string;
  from: string;
  to: string;
  mode: 'flight' | 'train' | 'bus' | 'taxi' | 'walk';
  carrier?: string;
  carrierCode?: string;
  service?: string;
  flightNumber?: string;
  durationMin: number;
  distanceMiles?: number;
  distanceKm?: number;
  frequencyDaily?: number;
  frequencyWeekly?: number;
  frequencyMin?: number;
  scheduledDeparture?: string;
  scheduledArrival?: string;
  departureTz?: string;
  arrivalTz?: string;
  operatessunday?: boolean;
  operatingHours?: { first: string; last: string };
  departureWindow?: { earliest: string; latest: string };
  onTimePct?: number;
  delayAvgMin?: number;
  costRange?: { min: number; max: number; currency: string };
  costRangeEur?: { min: number; max: number };
  costEur?: number;
  aircraft?: string;
  classes?: string[];
  wifi?: boolean;
  power?: boolean;
  cafeCar?: boolean;
  luggage?: {
    free?: boolean;
    noLimit?: boolean;
    checkedFree?: number;
    checkedCost?: number;
    carryOn?: boolean;
    carryOnCost?: number;
    racks?: boolean;
  };
  seasonal?: boolean;
  seasonStart?: string;
  seasonEnd?: string;
  recommended?: boolean;
  bookableAsConnection?: boolean;
  cancellationPolicy?: string;
  backupPriority?: number;
  notes?: string;
}

export interface RiskFactors {
  legDelayProbability: number[];
  connectionBufferMin: (number | null)[];
  sameDayAlternatives: number[];
  luggageTransfers: number;
  protectedTicket: boolean;
}

export interface Route {
  id: string;
  name: string;
  label: string;
  priority: number;
  segments: string[];
  totalLegs?: number;
  flights?: number;
  trains?: number;
  totalDurationEstimateMin?: number;
  rebookingRiskPct: number;
  riskFactors?: RiskFactors;
}

export interface BackupStrategy {
  jaxAtlDoubleCoverage?: {
    primary: { carrier: string; booking: string };
    insurance: {
      carrier: string;
      costRangeUsd: [number, number];
      cancelPolicy: string;
      checkedBagsFree?: number;
    };
  };
  atlItalyRebookingCascade?: {
    priority: number;
    destination: string;
    carrier: string;
    frequency: string;
  }[];
}

export interface Trip {
  id: string;
  travelers: number;
  origin: { city: string; code: string; lat: number; lng: number };
  destination: { city: string; code: string; type: string; name: string; lat: number; lng: number };
  departureDate: string;
  nodes: TransitNode[];
  edges: TransitEdge[];
  routes: Route[];
  backupStrategy?: BackupStrategy;
}
