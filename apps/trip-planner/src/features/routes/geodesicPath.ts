/**
 * Spherical great-circle (geodesic) arc interpolation.
 * Uses Slerp on the unit sphere — produces the true shortest path between two points.
 * For ATL→FCO this correctly curves northward over the North Atlantic (~52°N peak).
 */
export const geodesicArc = (
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  steps = 80,
): [number, number][] => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;

  const φ1 = toRad(fromLat);
  const λ1 = toRad(fromLng);
  const φ2 = toRad(toLat);
  const λ2 = toRad(toLng);

  // Angular distance between points (Haversine)
  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((φ2 - φ1) / 2) ** 2 +
          Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2,
      ),
    );

  // Collinear / same point guard
  if (d < 1e-10) return [[fromLat, fromLng]];

  return Array.from({ length: steps + 1 }, (_, i) => {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);

    // Interpolate on the unit sphere (Cartesian → back to lat/lng)
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);

    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lng = toDeg(Math.atan2(y, x));
    return [lat, lng] as [number, number];
  });
};

export interface GeoWaypoint {
  lat: number;
  lng: number;
  label: string;
}

/**
 * Sample named geographic waypoints along a flight path.
 * Approximates what region the plane is flying over at each fraction of the route.
 */
export const sampleRouteWaypoints = (
  arc: [number, number][],
  count = 4,
): GeoWaypoint[] => {
  if (arc.length < 2) return [];

  // Pick evenly-spaced interior points (skip endpoints — those are airports)
  return Array.from({ length: count }, (_, i) => {
    const idx = Math.round(((i + 1) / (count + 1)) * (arc.length - 1));
    const [lat, lng] = arc[idx];
    return { lat, lng, label: regionLabel(lat, lng) };
  });
};

/** Rough geographic region label from lat/lng */
const regionLabel = (lat: number, lng: number): string => {
  if (lng < -60 && lat > 40) return 'Off Atlantic Canada';
  if (lng < -30 && lng > -60 && lat > 45) return 'North Atlantic';
  if (lng < -10 && lng > -30 && lat > 50) return 'Mid-Atlantic';
  if (lng > -10 && lng < 0 && lat > 50) return 'Near Ireland';
  if (lng > 0 && lng < 10 && lat > 45) return 'Over France';
  if (lng > 10 && lat > 40) return 'Over Italy';
  if (lat < 35 && lng < -60) return 'Southeast US';
  if (lat < 40 && lng < -70) return 'Eastern US';
  return 'En route';
};
