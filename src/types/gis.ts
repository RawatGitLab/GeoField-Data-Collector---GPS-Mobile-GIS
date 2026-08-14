export type GeometryType = 'Point' | 'LineString' | 'Polygon';

export interface GpsTelemetry {
  latitude: number;
  longitude: number;
  accuracy: number; // in meters (±)
  altitude: number | null; // in meters
  altitudeAccuracy?: number | null;
  heading: number | null; // in degrees (0-360)
  speed: number | null; // in m/s or km/h
  timestamp: number;
}

export type GpsStatus = 'active' | 'searching' | 'permission_denied' | 'unavailable' | 'poor_accuracy' | 'simulated';

export interface PhotoAttachment {
  id: string;
  url: string;
  dataUrl?: string;
  name: string;
  timestamp: number;
  latitude?: number;
  longitude?: number;
  caption?: string;
}

export interface CustomField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'dropdown' | 'date' | 'boolean' | 'textarea';
  value: string | number | boolean;
  options?: string[];
}

export interface GisFeatureProperties {
  id: string;
  name: string;
  category: string;
  description?: string;
  surveyor: string;
  surveyDate: string;
  status?: string;
  condition?: string;
  remarks?: string;
  // Specific attributes
  material?: string;
  ownership?: string;
  landType?: string;
  calculatedLength?: number; // in meters
  calculatedArea?: number; // in square meters
  calculatedPerimeter?: number; // in meters
  customFields?: Record<string, string | number | boolean>;
  tags?: string[];
}

export interface GisGeometry {
  type: GeometryType;
  // Point: [lng, lat]
  // LineString: [[lng, lat], [lng, lat], ...]
  // Polygon: [[[lng, lat], [lng, lat], ...]]
  coordinates: number[] | number[][] | number[][][];
}

export interface GisFeature {
  id: string;
  type: 'Feature';
  geometry: GisGeometry;
  properties: GisFeatureProperties;
  gps?: {
    accuracy?: number;
    altitude?: number | null;
    heading?: number | null;
    speed?: number | null;
    capturedAt?: string;
  };
  photos?: PhotoAttachment[];
  syncStatus: 'synced' | 'pending_create' | 'pending_update' | 'pending_delete';
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  name?: string;
  crs?: {
    type: string;
    properties: {
      name: string;
    };
  };
  features: Array<{
    type: 'Feature';
    id?: string;
    geometry: GisGeometry;
    properties: Record<string, any>;
  }>;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'surveyor' | 'viewer';
  avatarUrl?: string;
}

export interface MapLayerConfig {
  id: string;
  name: string;
  visible: boolean;
  color: string;
  fillOpacity: number;
  weight: number;
}

export interface GisStats {
  totalFeatures: number;
  pointCount: number;
  lineCount: number;
  polygonCount: number;
  totalAreaM2: number;
  totalAreaHectares: number;
  totalDistanceKm: number;
  categories: Record<string, number>;
  syncedCount: number;
  pendingSyncCount: number;
}
