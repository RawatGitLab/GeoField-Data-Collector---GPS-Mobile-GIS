import { useState, useEffect, useCallback, useMemo } from 'react';
import { GisFeature, GeometryType, GisStats, UserProfile, MapLayerConfig } from '../types/gis';
import {
  getAllLocalFeatures,
  saveLocalFeature,
  deleteLocalFeature,
  getPendingSyncCount,
  markFeatureSynced,
} from '../utils/indexedDb';

export function useGisFeatures() {
  const [features, setFeatures] = useState<GisFeature[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // Filters & Search
  const [geometryFilter, setGeometryFilter] = useState<GeometryType | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFeature, setSelectedFeature] = useState<GisFeature | null>(null);

  // User session
  const [currentUser, setCurrentUser] = useState<UserProfile>({
    id: 'usr_001',
    name: 'Varun Rawat',
    email: 'varun.gis@geofield.org',
    role: 'admin',
  });

  // Layer Visibility Config
  const [layers, setLayers] = useState<MapLayerConfig[]>([
    { id: 'points', name: 'Points (Wells, Benchmarks, Assets)', visible: true, color: '#3b82f6', fillOpacity: 0.9, weight: 2 },
    { id: 'lines', name: 'Lines (Trails, Roads, Pipelines)', visible: true, color: '#10b981', fillOpacity: 0.8, weight: 4 },
    { id: 'polygons', name: 'Polygons (Forests, Parcels, Catchments)', visible: true, color: '#8b5cf6', fillOpacity: 0.25, weight: 3 },
    { id: 'gps_track', name: 'Live GPS Survey Breadcrumb', visible: true, color: '#f59e0b', fillOpacity: 0.8, weight: 3 },
  ]);

  // Load initial features from IndexedDB and attempt fetch from server
  const loadFeatures = useCallback(async () => {
    try {
      setLoading(true);
      // 1. First load immediately from IndexedDB for zero-latency offline start
      const local = await getAllLocalFeatures();
      setFeatures(local);
      const pendingCount = await getPendingSyncCount();
      setPendingSyncCount(pendingCount);

      // 2. If online, fetch latest from server
      if (navigator.onLine) {
        try {
          const res = await fetch('/api/features');
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.data)) {
              // Merge server features into local IndexedDB
              for (const feat of data.data) {
                await saveLocalFeature({ ...feat, syncStatus: 'synced' });
              }
              const updatedLocal = await getAllLocalFeatures();
              setFeatures(updatedLocal);
            }
          }
        } catch (serverErr) {
          console.warn('Backend server unreachable, relying on local offline database', serverErr);
        }
      }
    } catch (err) {
      console.error('Error loading GIS features', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Save or Update Feature
  const saveFeature = useCallback(
    async (feature: GisFeature): Promise<GisFeature> => {
      const now = new Date().toISOString();
      const isNew = !feature.id;
      const featureId = feature.id || `feat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

      const completeFeature: GisFeature = {
        ...feature,
        id: featureId,
        type: 'Feature',
        properties: {
          ...feature.properties,
          id: featureId,
          surveyor: feature.properties.surveyor || currentUser.name,
          surveyDate: feature.properties.surveyDate || now.split('T')[0],
        },
        syncStatus: isOnline ? 'synced' : isNew ? 'pending_create' : 'pending_update',
        createdAt: feature.createdAt || now,
        updatedAt: now,
        createdBy: currentUser.name,
      };

      // 1. Optimistically update state
      setFeatures((prev) => {
        const idx = prev.findIndex((f) => f.id === featureId);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = completeFeature;
          return copy;
        }
        return [completeFeature, ...prev];
      });

      // 2. Save locally in IndexedDB
      await saveLocalFeature(completeFeature);

      // 3. If online, send to backend API
      if (isOnline) {
        try {
          const url = isNew ? '/api/features' : `/api/features/${featureId}`;
          const method = isNew ? 'POST' : 'PUT';
          const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(completeFeature),
          });
          if (res.ok) {
            await markFeatureSynced(featureId);
          }
        } catch (apiErr) {
          console.warn('Direct server sync failed, queued in offline storage', apiErr);
        }
      }

      const pending = await getPendingSyncCount();
      setPendingSyncCount(pending);
      return completeFeature;
    },
    [currentUser.name, isOnline]
  );

  // Delete feature
  const removeFeature = useCallback(
    async (id: string): Promise<boolean> => {
      setFeatures((prev) => prev.filter((f) => f.id !== id));
      await deleteLocalFeature(id);

      if (isOnline) {
        try {
          await fetch(`/api/features/${id}`, { method: 'DELETE' });
        } catch (apiErr) {
          console.warn('Server delete failed, marked in local sync queue', apiErr);
        }
      }

      const pending = await getPendingSyncCount();
      setPendingSyncCount(pending);
      if (selectedFeature?.id === id) {
        setSelectedFeature(null);
      }
      return true;
    },
    [isOnline, selectedFeature]
  );

  // Manual Trigger Sync with backend
  const syncWithServer = useCallback(async () => {
    if (!navigator.onLine) {
      setSyncMessage('Device is currently offline. Will sync when network is restored.');
      setTimeout(() => setSyncMessage(null), 4000);
      return;
    }

    try {
      setIsSyncing(true);
      setSyncMessage('Synchronizing field features with central server...');

      // Load all local features and send to server
      const localFeatures = await getAllLocalFeatures();
      const syncItems = localFeatures.map((feat) => ({
        id: feat.id,
        action: feat.syncStatus === 'synced' ? 'pending_update' : feat.syncStatus,
        feature: feat,
      }));

      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: syncItems }),
      });

      if (res.ok) {
        const result = await res.json();
        // Mark all as synced
        for (const f of localFeatures) {
          await markFeatureSynced(f.id);
        }
        await loadFeatures();
        setSyncMessage(`✓ Sync Complete: ${result.totalProcessed || localFeatures.length} features synchronized.`);
      } else {
        setSyncMessage('Sync request returned an error. Local copy safely preserved.');
      }
    } catch (err) {
      setSyncMessage('Network timeout during sync. Local data safe.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncMessage(null), 4000);
    }
  }, [loadFeatures]);

  // Online / Offline listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncWithServer();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    loadFeatures();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadFeatures, syncWithServer]);

  // Layer toggle
  const toggleLayer = useCallback((layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l))
    );
  }, []);

  // Filtered features
  const filteredFeatures = useMemo(() => {
    return features.filter((feat) => {
      if (geometryFilter !== 'All' && feat.geometry.type !== geometryFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && feat.properties.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = feat.properties.name?.toLowerCase().includes(q);
        const matchDesc = feat.properties.description?.toLowerCase().includes(q);
        const matchCategory = feat.properties.category?.toLowerCase().includes(q);
        const matchSurveyor = feat.properties.surveyor?.toLowerCase().includes(q);
        if (!matchName && !matchDesc && !matchCategory && !matchSurveyor) {
          return false;
        }
      }
      return true;
    });
  }, [features, geometryFilter, categoryFilter, searchQuery]);

  // Computed GIS Stats
  const stats: GisStats = useMemo(() => {
    let pointCount = 0;
    let lineCount = 0;
    let polygonCount = 0;
    let totalAreaM2 = 0;
    let totalDistanceKm = 0;
    const categories: Record<string, number> = {};

    features.forEach((f) => {
      if (f.geometry.type === 'Point') pointCount++;
      if (f.geometry.type === 'LineString') {
        lineCount++;
        totalDistanceKm += (f.properties.calculatedLength || 0) / 1000;
      }
      if (f.geometry.type === 'Polygon') {
        polygonCount++;
        totalAreaM2 += f.properties.calculatedArea || 0;
      }
      const cat = f.properties.category || 'Uncategorized';
      categories[cat] = (categories[cat] || 0) + 1;
    });

    return {
      totalFeatures: features.length,
      pointCount,
      lineCount,
      polygonCount,
      totalAreaM2,
      totalAreaHectares: totalAreaM2 / 10000,
      totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
      categories,
      syncedCount: features.filter((f) => f.syncStatus === 'synced').length,
      pendingSyncCount,
    };
  }, [features, pendingSyncCount]);

  return {
    features,
    filteredFeatures,
    loading,
    isOnline,
    pendingSyncCount,
    isSyncing,
    syncMessage,
    geometryFilter,
    setGeometryFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    selectedFeature,
    setSelectedFeature,
    currentUser,
    setCurrentUser,
    layers,
    toggleLayer,
    saveFeature,
    removeFeature,
    syncWithServer,
    stats,
    loadFeatures,
  };
}
