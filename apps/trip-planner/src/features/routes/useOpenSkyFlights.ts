import { useState, useEffect, useCallback } from 'react';

// OpenSky Network REST API — free, no auth required for state vectors.
// Docs: https://opensky-network.org/apidoc/rest.html
const OPENSKY_BASE = 'https://opensky-network.org/api';

// State vector field indices (from OpenSky docs)
const IDX_ICAO24 = 0;
const IDX_CALLSIGN = 1;
const IDX_LNG = 5;
const IDX_LAT = 6;
const IDX_BARO_ALT = 7;
const IDX_ON_GROUND = 8;
const IDX_VELOCITY = 9;    // m/s
const IDX_HEADING = 10;

export interface LiveFlightPosition {
  icao24: string;
  callsign: string;
  lat: number;
  lng: number;
  altitudeM: number;
  onGround: boolean;
  velocityMps: number;
  headingDeg: number;
}

// Bounding box covering JAX→ATL→(North Atlantic)→FCO/MXP/VCE/NAP + Italian peninsula
// lamin, lomin, lamax, lomax
const ROUTE_BBOX = { lamin: 25, lomin: -90, lamax: 65, lomax: 20 };

// Delta callsign prefixes we care about
const DELTA_CALLSIGNS = new Set(['DAL214', 'DAL66', 'DAL', 'DAL1', 'DAL2']);

// Map our flight numbers to OpenSky callsigns (padded to 8 chars by OpenSky, right-padded with spaces)
export const FLIGHT_CALLSIGN_MAP: Record<string, string> = {
  DL214: 'DAL214',
  DL66: 'DAL66',
};

interface OpenSkyResponse {
  time: number;
  states: (string | number | boolean | null)[][] | null;
}

interface UseOpenSkyFlightsResult {
  flights: LiveFlightPosition[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => void;
}

/**
 * Polls OpenSky Network for live positions of flights in our route corridor.
 * Returns all airborne flights in the bounding box, plus targeted Delta flights.
 *
 * Refresh interval: 30s (OpenSky anonymous rate limit is generous for bbox queries).
 */
export const useOpenSkyFlights = (enabled = true): UseOpenSkyFlightsResult => {
  const [flights, setFlights] = useState<LiveFlightPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    const controller = new AbortController();

    const fetch_ = async () => {
      setLoading(true);
      setError(null);

      try {
        const { lamin, lomin, lamax, lomax } = ROUTE_BBOX;
        const url = `${OPENSKY_BASE}/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;

        const res = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          throw new Error(`OpenSky API ${res.status}: ${res.statusText}`);
        }

        const data: OpenSkyResponse = await res.json();
        if (cancelled) return;

        if (!data.states) {
          setFlights([]);
          setLastUpdated(new Date());
          return;
        }

        const parsed: LiveFlightPosition[] = data.states
          .filter((s) => {
            const lat = s[IDX_LAT] as number | null;
            const lng = s[IDX_LNG] as number | null;
            const onGround = s[IDX_ON_GROUND] as boolean;
            // Must have position, must be airborne
            return lat !== null && lng !== null && !onGround;
          })
          .map((s) => ({
            icao24: String(s[IDX_ICAO24] ?? ''),
            callsign: String(s[IDX_CALLSIGN] ?? '').trim(),
            lat: s[IDX_LAT] as number,
            lng: s[IDX_LNG] as number,
            altitudeM: (s[IDX_BARO_ALT] as number | null) ?? 0,
            onGround: s[IDX_ON_GROUND] as boolean,
            velocityMps: (s[IDX_VELOCITY] as number | null) ?? 0,
            headingDeg: (s[IDX_HEADING] as number | null) ?? 0,
          }))
          // Keep only Delta transatlantic flights (callsign starts with DAL and is not trivially short)
          .filter((f) => f.callsign.startsWith('DAL') && f.callsign.length >= 4);

        setFlights(parsed);
        setLastUpdated(new Date());
      } catch (e) {
        if (cancelled) return;
        if (e instanceof DOMException && e.name === 'AbortError') return;
        const msg = e instanceof Error ? e.message : 'Unknown error';
        setError(msg);
        console.warn('[OpenSky] Failed to fetch flight data:', msg);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetch_();

    // Poll every 30 seconds
    const interval = setInterval(fetch_, 30_000);

    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(interval);
    };
  }, [enabled, tick]);

  return { flights, loading, error, lastUpdated, refresh };
};

/** Find the live position for a specific flight number (e.g. "DL214") */
export const findFlight = (
  flights: LiveFlightPosition[],
  flightNumber: string,
): LiveFlightPosition | undefined => {
  const callsign = FLIGHT_CALLSIGN_MAP[flightNumber];
  if (!callsign) return undefined;
  return flights.find((f) => f.callsign === callsign);
};
