import React from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useTripStore } from '../../stores/useTripStore.ts';
import { useUIStore } from '../../stores/useUIStore.ts';
import { getRouteColor, routeColorToHsl } from './routeStyles.ts';
import { geodesicArc, sampleRouteWaypoints } from './geodesicPath.ts';
import { useOpenSkyFlights, findFlight, FLIGHT_CALLSIGN_MAP } from './useOpenSkyFlights.ts';

export const GeoView = (): React.JSX.Element => {
  const trip = useTripStore((s) => s.trip);
  const selectedRoutes = useUIStore((s) => s.selectedRoutes);
  const openDrawer = useUIStore((s) => s.openDrawer);

  const { flights, loading: flightsLoading, error: flightsError, lastUpdated, refresh } = useOpenSkyFlights();

  if (!trip) {
    return (
      <div className="flex items-center justify-center h-[600px] text-gray-400">
        Loading trip data…
      </div>
    );
  }

  const nodeById = new Map(trip.nodes.map((n) => [n.id, n]));

  // Build route polylines with proper geodesic arcs for flights
  const routePolylines = trip.routes
    .filter((r) => selectedRoutes.includes(r.id))
    .map((route) => {
      const color = routeColorToHsl(getRouteColor(route.id));
      const segmentPaths = route.segments.map((segId) => {
        const edge = trip.edges.find((e) => e.id === segId);
        if (!edge) return null;
        const from = nodeById.get(edge.from);
        const to = nodeById.get(edge.to);
        if (!from || !to) return null;

        const points =
          edge.mode === 'flight'
            ? geodesicArc(from.lat, from.lng, to.lat, to.lng, 80)
            : ([[from.lat, from.lng], [to.lat, to.lng]] as [number, number][]);

        // Sample waypoints along long-haul flight arcs for region labels
        const waypoints =
          edge.mode === 'flight' && Math.abs(to.lng - from.lng) > 20
            ? sampleRouteWaypoints(points, 3)
            : [];

        return { edge, points, waypoints, color };
      }).filter((s): s is NonNullable<typeof s> => s !== null);

      return { route, segments: segmentPaths };
    });

  // Find live positions for our specific Delta flights
  const dl214 = findFlight(flights, 'DL214');
  const dl66 = findFlight(flights, 'DL66');

  const formatTime = (d: Date | null) =>
    d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';

  return (
    <div className="w-full flex flex-col">
      {/* Live flight status bar */}
      <div className="flex items-center gap-4 px-4 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 text-sm">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              flightsLoading
                ? 'bg-yellow-400 animate-pulse'
                : flightsError
                  ? 'bg-red-500'
                  : 'bg-green-500'
            }`}
          />
          <span className="text-gray-600 dark:text-gray-400 font-medium">
            Live flights
          </span>
          {lastUpdated && (
            <span className="text-gray-400 dark:text-gray-600 text-xs">
              updated {formatTime(lastUpdated)}
            </span>
          )}
        </div>

        {/* Flight position badges */}
        {Object.entries(FLIGHT_CALLSIGN_MAP).map(([flightNum]) => {
          const pos = flightNum === 'DL214' ? dl214 : flightNum === 'DL66' ? dl66 : undefined;
          return (
            <div key={flightNum} className="flex items-center gap-1.5">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full border-2 border-white ${
                  pos ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              />
              <span className={`font-mono text-xs ${pos ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`}>
                {flightNum}
              </span>
              {pos ? (
                <span className="text-xs text-gray-500">
                  {pos.altitudeM > 0 ? `${Math.round(pos.altitudeM / 0.3048 / 100) * 100}ft` : 'ground'}
                  {' · '}
                  {Math.round(pos.velocityMps * 1.94384)}kts
                </span>
              ) : (
                <span className="text-xs text-gray-400">not airborne</span>
              )}
            </div>
          );
        })}

        {flightsError && (
          <span className="text-xs text-red-500 ml-auto">{flightsError}</span>
        )}

        <button
          onClick={refresh}
          disabled={flightsLoading}
          className="ml-auto text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 disabled:opacity-40 transition-colors"
          aria-label="Refresh live flight data"
        >
          ↻ Refresh
        </button>
      </div>

      <div className="w-full h-[580px] border-b border-gray-100 dark:border-gray-800">
        <MapContainer
          center={[40, -10]}
          zoom={3}
          style={{ width: '100%', height: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Route polylines — geodesic arcs for flights, straight lines for trains/buses */}
          {routePolylines.map(({ route, segments }) =>
            segments.map(({ edge, points, color }) => (
              <Polyline
                key={`${route.id}-${edge.id}`}
                positions={points}
                pathOptions={{
                  color,
                  weight: edge.mode === 'flight' ? 3 : 2,
                  opacity: 0.8,
                }}
              >
                <Tooltip>
                  <span className="font-medium">
                    {edge.carrier ?? edge.service ?? edge.mode}
                  </span>
                  {edge.flightNumber && (
                    <>
                      <br />
                      <span className="text-xs text-gray-500">{edge.flightNumber}</span>
                    </>
                  )}
                  <br />
                  <span className="text-xs text-gray-500">{edge.durationMin}min</span>
                </Tooltip>
              </Polyline>
            ))
          )}

          {/* Waypoint labels along trans-Atlantic arcs */}
          {routePolylines.map(({ route, segments }) =>
            segments.flatMap(({ edge, waypoints, color }) =>
              waypoints.map((wp, i) => (
                <CircleMarker
                  key={`wp-${route.id}-${edge.id}-${i}`}
                  center={[wp.lat, wp.lng]}
                  radius={3}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.5,
                    weight: 1,
                  }}
                >
                  <Tooltip permanent={false} direction="top">
                    <span className="text-xs">{wp.label}</span>
                  </Tooltip>
                </CircleMarker>
              ))
            )
          )}

          {/* Node markers */}
          {trip.nodes.map((node) => (
            <CircleMarker
              key={node.id}
              center={[node.lat, node.lng]}
              radius={node.hub ? 10 : 7}
              pathOptions={{
                color: 'white',
                fillColor: node.hub ? 'hsl(221, 54%, 50%)' : 'hsl(215, 25%, 45%)',
                fillOpacity: 1,
                weight: 2,
              }}
              eventHandlers={{ click: () => openDrawer({ type: 'node', id: node.id }) }}
            >
              <Tooltip>
                <span className="font-medium">{node.name ?? node.city}</span>
                <br />
                <span className="text-xs capitalize">{node.type.replace('_', ' ')}</span>
              </Tooltip>
            </CircleMarker>
          ))}

          {/* Live Delta flight positions from OpenSky */}
          {flights.map((flight) => (
            <CircleMarker
              key={flight.icao24}
              center={[flight.lat, flight.lng]}
              radius={6}
              pathOptions={{
                color: 'white',
                fillColor: '#1E40AF',
                fillOpacity: 0.95,
                weight: 2,
              }}
            >
              <Tooltip direction="top" offset={[0, -8]}>
                <div className="text-xs leading-tight">
                  <div className="font-bold text-blue-800">{flight.callsign}</div>
                  <div className="text-gray-600">
                    Alt: {Math.round(flight.altitudeM / 0.3048 / 100) * 100}ft
                  </div>
                  <div className="text-gray-600">
                    Speed: {Math.round(flight.velocityMps * 1.94384)}kts
                  </div>
                  <div className="text-gray-600">
                    Hdg: {Math.round(flight.headingDeg)}°
                  </div>
                  <div className="text-gray-400 text-[10px]">
                    {flight.lat.toFixed(2)}°N {Math.abs(flight.lng).toFixed(2)}°{flight.lng < 0 ? 'W' : 'E'}
                  </div>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Live flights legend */}
      {flights.length > 0 && (
        <div className="px-4 py-2 text-xs text-gray-500 dark:text-gray-500 bg-gray-50 dark:bg-gray-900">
          <span className="font-medium text-blue-600 dark:text-blue-400">{flights.length}</span>
          {' '}Delta transatlantic flight{flights.length !== 1 ? 's' : ''} currently airborne in the corridor
        </div>
      )}
    </div>
  );
};
