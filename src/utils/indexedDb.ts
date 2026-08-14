import { GisFeature } from '../types/gis';

// Increment / modernize DB name to ensure returning users and deployed instances start completely clean
const DB_NAME = 'GeoFieldGIS_App_V2';
const DB_VERSION = 1;
const STORE_FEATURES = 'features';
const STORE_SYNC_QUEUE = 'sync_queue';

// Legacy sample IDs to explicitly discard/purge if ever found in storage
const LEGACY_SAMPLE_IDS = new Set([
  'feat_pt_001',
  'feat_pt_002',
  'feat_pt_003',
  'feat_ln_001',
  'feat_poly_001',
]);

// Cleanup old legacy DBs once on load
if (typeof window !== 'undefined' && 'indexedDB' in window) {
  try {
    indexedDB.deleteDatabase('GeoFieldGIS_DB');
  } catch (e) {
    console.debug('No legacy DB to remove', e);
  }
}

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
      const tx = db.transaction(STORE_FEATURES, 'readwrite');
      const store = tx.objectStore(STORE_FEATURES);
      const req = store.getAll();
      req.onsuccess = () => {
        const rawResults = (req.result as GisFeature[]) || [];
        // Filter out and purge any legacy sample features
        const cleanResults: GisFeature[] = [];
        for (const feat of rawResults) {
          if (feat && feat.id && LEGACY_SAMPLE_IDS.has(feat.id)) {
            // Delete legacy sample from store
            try {
              store.delete(feat.id);
            } catch {}
          } else if (feat && feat.id) {
            cleanResults.push(feat);
          }
        }
        resolve(cleanResults);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB unavailable, returning empty list', err);
    return [];
  }
}

export async function clearAllLocalFeatures(): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_FEATURES, STORE_SYNC_QUEUE], 'readwrite');
      tx.objectStore(STORE_FEATURES).clear();
      tx.objectStore(STORE_SYNC_QUEUE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Failed to clear IndexedDB features', err);
  }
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
