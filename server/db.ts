import { GisFeature } from '../src/types/gis';
import { INITIAL_SAMPLE_FEATURES } from '../src/utils/sampleData';
import { calculateDistance } from '../src/utils/geoCalculations';

/**
 * Spatial Feature Store with MongoDB-compatible GeoJSON and 2dsphere indexing simulation
 */
class SpatialDataStore {
  private features: Map<string, GisFeature> = new Map();

  constructor() {
    this.seed();
  }

  private seed() {
    INITIAL_SAMPLE_FEATURES.forEach((f) => {
      this.features.set(f.id, { ...f });
    });
  }

  public getAll(): GisFeature[] {
    return Array.from(this.features.values());
  }

  public getById(id: string): GisFeature | undefined {
    return this.features.get(id);
  }

  public create(feature: GisFeature): GisFeature {
    const newFeature: GisFeature = {
      ...feature,
      id: feature.id || `feat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      createdAt: feature.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      syncStatus: 'synced',
    };
    this.features.set(newFeature.id, newFeature);
    return newFeature;
  }

  public update(id: string, updates: Partial<GisFeature>): GisFeature | null {
    const existing = this.features.get(id);
    if (!existing) return null;

    const updated: GisFeature = {
      ...existing,
      ...updates,
      properties: {
        ...existing.properties,
        ...(updates.properties || {}),
      },
      updatedAt: new Date().toISOString(),
      syncStatus: 'synced',
    };
    this.features.set(id, updated);
    return updated;
  }

  public delete(id: string): boolean {
    return this.features.delete(id);
  }

  /**
   * MongoDB $near spatial query simulation
   */
  public findNearby(lng: number, lat: number, maxDistanceMeters: number = 5000): GisFeature[] {
    const results: Array<{ feature: GisFeature; distance: number }> = [];

    this.features.forEach((feat) => {
      let featCoord: [number, number] | null = null;

      if (feat.geometry.type === 'Point') {
        featCoord = feat.geometry.coordinates as [number, number];
      } else if (feat.geometry.type === 'LineString') {
        const coords = feat.geometry.coordinates as number[][];
        if (coords && coords.length > 0) featCoord = coords[0] as [number, number];
      } else if (feat.geometry.type === 'Polygon') {
        const rings = feat.geometry.coordinates as number[][][];
        if (rings && rings[0] && rings[0].length > 0) featCoord = rings[0][0] as [number, number];
      }

      if (featCoord) {
        const dist = calculateDistance([lng, lat], featCoord);
        if (dist <= maxDistanceMeters) {
          results.push({ feature: feat, distance: dist });
        }
      }
    });

    results.sort((a, b) => a.distance - b.distance);
    return results.map((r) => r.feature);
  }

  /**
   * Bounding box spatial filter
   */
  public findWithinBBox(minLng: number, minLat: number, maxLng: number, maxLat: number): GisFeature[] {
    return Array.from(this.features.values()).filter((f) => {
      if (f.geometry.type === 'Point') {
        const [x, y] = f.geometry.coordinates as number[];
        return x >= minLng && x <= maxLng && y >= minLat && y <= maxLat;
      }
      return true;
    });
  }

  /**
   * Batch synchronization handler for offline sync
   */
  public syncBatch(
    items: Array<{ id: string; action: string; feature?: GisFeature }>
  ): { syncedIds: string[]; totalProcessed: number } {
    const syncedIds: string[] = [];

    items.forEach((item) => {
      if (item.action === 'pending_create' && item.feature) {
        this.create(item.feature);
        syncedIds.push(item.id);
      } else if (item.action === 'pending_update' && item.feature) {
        this.update(item.id, item.feature);
        syncedIds.push(item.id);
      } else if (item.action === 'pending_delete') {
        this.delete(item.id);
        syncedIds.push(item.id);
      }
    });

    return { syncedIds, totalProcessed: items.length };
  }
}

export const db = new SpatialDataStore();
