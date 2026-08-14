import { GisFeature } from '../types/gis';
import { INITIAL_SAMPLE_FEATURES } from './sampleData';

const DB_NAME = 'GeoFieldGIS_DB';
const DB_VERSION = 1;
const STORE_FEATURES = 'features';
const STORE_SYNC_QUEUE = 'sync_queue';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_FEATURES)) {
        db.createObjectStore(STORE_FEATURES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllLocalFeatures(): Promise<GisFeature[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_FEATURES, 'readonly');
      const store = tx.objectStore(STORE_FEATURES);
      const req = store.getAll();
      req.onsuccess = () => {
        const results = req.result as GisFeature[];
        if (!results || results.length === 0) {
          // Initialize with initial samples
          initSampleFeatures(db).then((samples) => resolve(samples));
        } else {
          resolve(results);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB unavailable, falling back to in-memory store', err);
    return INITIAL_SAMPLE_FEATURES;
  }
}

async function initSampleFeatures(db: IDBDatabase): Promise<GisFeature[]> {
  const tx = db.transaction(STORE_FEATURES, 'readwrite');
  const store = tx.objectStore(STORE_FEATURES);
  INITIAL_SAMPLE_FEATURES.forEach((f) => store.put(f));
  return new Promise((resolve) => {
    tx.oncomplete = () => resolve(INITIAL_SAMPLE_FEATURES);
  });
}

export async function saveLocalFeature(feature: GisFeature): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_FEATURES, STORE_SYNC_QUEUE], 'readwrite');
      const featureStore = tx.objectStore(STORE_FEATURES);
      const syncStore = tx.objectStore(STORE_SYNC_QUEUE);

      featureStore.put(feature);

      if (feature.syncStatus !== 'synced') {
        syncStore.put({
          id: feature.id,
          action: feature.syncStatus,
          feature,
          timestamp: Date.now(),
        });
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Failed to save to local IndexedDB', err);
  }
}

export async function deleteLocalFeature(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_FEATURES, STORE_SYNC_QUEUE], 'readwrite');
      const featureStore = tx.objectStore(STORE_FEATURES);
      const syncStore = tx.objectStore(STORE_SYNC_QUEUE);

      featureStore.delete(id);
      syncStore.put({
        id,
        action: 'pending_delete',
        timestamp: Date.now(),
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Failed to delete from IndexedDB', err);
  }
}

export async function markFeatureSynced(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORE_FEATURES, STORE_SYNC_QUEUE], 'readwrite');
    const featureStore = tx.objectStore(STORE_FEATURES);
    const syncStore = tx.objectStore(STORE_SYNC_QUEUE);

    const getReq = featureStore.get(id);
    getReq.onsuccess = () => {
      if (getReq.result) {
        const feat = getReq.result as GisFeature;
        feat.syncStatus = 'synced';
        featureStore.put(feat);
      }
    };
    syncStore.delete(id);
  } catch (err) {
    console.error('Failed to mark feature synced', err);
  }
}

export async function getPendingSyncCount(): Promise<number> {
  try {
    const db = await openDatabase();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
      const store = tx.objectStore(STORE_SYNC_QUEUE);
      const countReq = store.count();
      countReq.onsuccess = () => resolve(countReq.result);
      countReq.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}
