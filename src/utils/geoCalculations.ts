/**
 * Geodetic and GIS Spatial Calculations
 * Strictly WGS 84 / EPSG:4326 compliant
 */

const EARTH_RADIUS_METERS = 6371008.8; // Mean Earth Radius in meters

/**
 * Calculates distance between two [lng, lat] coordinates in meters (Haversine formula)
 */
export function calculateDistance(coord1: [number, number], coord2: [number, number]): number {
  const [lon1, lat1] = coord1;
  const [lon2, lat2] = coord2;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

/**
 * Calculates total length of a LineString or coordinate array in meters
 */
export function calculateLineLength(coordinates: number[][]): number {
  if (!coordinates || coordinates.length < 2) return 0;
  let totalMeters = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    totalMeters += calculateDistance(
      [coordinates[i][0], coordinates[i][1]],
      [coordinates[i + 1][0], coordinates[i + 1][1]]
    );
  }
  return totalMeters;
}

/**
 * Calculates spherical area of a polygon in square meters
 * Uses the spherical excess formula
 */
export function calculatePolygonArea(ring: number[][]): number {
  if (!ring || ring.length < 3) return 0;

  // Make sure ring has at least 3 unique vertices
  let total = 0;
  const len = ring.length;

  for (let i = 0; i < len; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % len];

    const lon1 = (p1[0] * Math.PI) / 180;
    const lat1 = (p1[1] * Math.PI) / 180;
    const lon2 = (p2[0] * Math.PI) / 180;
    const lat2 = (p2[1] * Math.PI) / 180;

    total += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  const area = Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
  return area;
}

/**
 * Calculates perimeter of a polygon ring in meters
 */
export function calculatePolygonPerimeter(ring: number[][]): number {
  if (!ring || ring.length < 2) return 0;
  let perimeter = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    perimeter += calculateDistance(
      [ring[i][0], ring[i][1]],
      [ring[i + 1][0], ring[i + 1][1]]
    );
  }
  // If not explicitly closed, add closing segment
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    perimeter += calculateDistance([last[0], last[1]], [first[0], first[1]]);
  }
  return perimeter;
}

/**
 * Computes bounding box [minLng, minLat, maxLng, maxLat] for any coordinate list
 */
export function computeBoundingBox(coords: number[][]): [number, number, number, number] {
  if (!coords || coords.length === 0) return [0, 0, 0, 0];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const c of coords) {
    if (c[0] < minX) minX = c[0];
    if (c[1] < minY) minY = c[1];
    if (c[0] > maxX) maxX = c[0];
    if (c[1] > maxY) maxY = c[1];
  }

  return [minX, minY, maxX, maxY];
}

/**
 * Formats distance into meters or kilometers
 */
export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${Math.round(meters)} m`;
}

/**
 * Formats area into m², hectares, or km²
 */
export function formatArea(m2: number): { primary: string; secondary: string } {
  const hectares = m2 / 10000;
  const km2 = m2 / 1000000;

  if (hectares >= 100) {
    return {
      primary: `${km2.toFixed(2)} km²`,
      secondary: `${hectares.toFixed(2)} ha`,
    };
  } else if (hectares >= 0.01) {
    return {
      primary: `${hectares.toFixed(2)} ha`,
      secondary: `${Math.round(m2).toLocaleString()} m²`,
    };
  } else {
    return {
      primary: `${Math.round(m2).toLocaleString()} m²`,
      secondary: `${(m2 * 10.7639).toFixed(1)} sq ft`,
    };
  }
}

/**
 * Formats coordinates into standard Decimal Degrees string
 */
export function formatCoordinates(lng: number, lat: number): string {
  const latStr = `${Math.abs(lat).toFixed(6)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lngStr = `${Math.abs(lng).toFixed(6)}° ${lng >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lngStr}`;
}

/**
 * Formats coordinate to Degrees Minutes Seconds (DMS)
 */
export function toDms(degrees: number, isLatitude: boolean): string {
  const absolute = Math.abs(degrees);
  const deg = Math.floor(absolute);
  const minutesNotTruncated = (absolute - deg) * 60;
  const min = Math.floor(minutesNotTruncated);
  const sec = ((minutesNotTruncated - min) * 60).toFixed(2);
  const direction = isLatitude ? (degrees >= 0 ? 'N' : 'S') : degrees >= 0 ? 'E' : 'W';
  return `${deg}° ${min}' ${sec}" ${direction}`;
}

/**
 * Ensures a polygon ring is closed (first coord === last coord)
 */
export function ensureClosedRing(coords: number[][]): number[][] {
  if (!coords || coords.length < 3) return coords;
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    return [...coords, [first[0], first[1]]];
  }
  return coords;
}

/**
 * Ensures polygon ring has clockwise winding order (ESRI Shapefile standard for exterior ring)
 */
export function ensureClockwise(ring: number[][]): number[][] {
  if (!ring || ring.length < 3) return ring;
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    sum += (p2[0] - p1[0]) * (p2[1] + p1[1]);
  }
  // If sum < 0, it is counter-clockwise -> reverse it to make it clockwise
  if (sum < 0) {
    return [...ring].reverse();
  }
  return ring;
}
