import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import {
  GisFeature,
  GpsTelemetry,
  GeometryType,
  MapLayerConfig,
} from '../types/gis';
import {
  calculateDistance,
  calculateLineLength,
  calculatePolygonArea,
  calculatePolygonPerimeter,
  formatDistance,
  formatArea,
} from '../utils/geoCalculations';
import {
  Crosshair,
  Layers,
  Maximize2,
  Check,
  Undo,
  X,
  Navigation2,
  Info,
  MapPin,
  Camera,
  Activity,
} from 'lucide-react';

export type BasemapType = 'osm' | 'satellite' | 'topo' | 'dark' | 'light';

interface BasemapConfig {
  name: string;
  url: string;
  attribution: string;
  maxZoom: number;
  maxNativeZoom: number;
  subdomains?: string | string[];
}

const BASEMAP_URLS: Record<BasemapType, BasemapConfig> = {
  osm: {
    name: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 22,
    maxNativeZoom: 19,
    subdomains: ['a', 'b', 'c'],
  },
  satellite: {
    name: 'Satellite (Esri World)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 22,
    maxNativeZoom: 18, // Prevents Esri "Map data not yet available" tiles when zooming past native resolution
  },
  topo: {
    name: 'Topographic (OpenTopo)',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap, SRTM | Map style: &copy; OpenTopoMap',
    maxZoom: 22,
    maxNativeZoom: 17,
    subdomains: ['a', 'b', 'c'],
  },
  dark: {
    name: 'Dark Matter (Carto)',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CartoDB',
    maxZoom: 22,
    maxNativeZoom: 19,
    subdomains: 'abcd',
  },
  light: {
    name: 'Positron Light (Carto)',
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; CartoDB',
    maxZoom: 22,
    maxNativeZoom: 19,
    subdomains: 'abcd',
  },
};

interface MapViewProps {
  features: GisFeature[];
  gpsTelemetry: GpsTelemetry;
  activeGeometryDrawing: GeometryType | null;
  drawingCoordinates: number[][]; // [[lng, lat], ...]
  onAddDrawingCoordinate: (coord: [number, number]) => void;
  onUndoDrawingCoordinate: () => void;
  onCancelDrawing: () => void;
  onFinishDrawing: () => void;
  isRecordingTrack: boolean;
  recordedTrack: number[][];
  onSelectFeature: (feature: GisFeature) => void;
  layers: MapLayerConfig[];
  targetZoomFeature?: GisFeature | null;
  onLocateCurrentGps?: () => Promise<[number, number] | null>;
  isActive?: boolean;
}

export const MapView: React.FC<MapViewProps> = ({
  features,
  gpsTelemetry,
  activeGeometryDrawing,
  drawingCoordinates,
  onAddDrawingCoordinate,
  onUndoDrawingCoordinate,
  onCancelDrawing,
  onFinishDrawing,
  isRecordingTrack,
  recordedTrack,
  onSelectFeature,
  layers,
  targetZoomFeature,
  onLocateCurrentGps,
  isActive = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseTileLayerRef = useRef<L.TileLayer | null>(null);

  // Layer groups
  const vectorLayerGroupRef = useRef<L.FeatureGroup | null>(null);
  const gpsMarkerGroupRef = useRef<L.LayerGroup | null>(null);
  const drawingLayerGroupRef = useRef<L.LayerGroup | null>(null);

  const [currentBasemap, setCurrentBasemap] = useState<BasemapType>('satellite');
  const [showBasemapPicker, setShowBasemapPicker] = useState<boolean>(false);
  const [userFollowsGps, setUserFollowsGps] = useState<boolean>(true);
  const [isLocatingGps, setIsLocatingGps] = useState<boolean>(false);

  // Auto-resize Map on active tab change or container dimension change
  useEffect(() => {
    if (!mapRef.current) return;
    if (isActive) {
      const timer = setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const observer = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    });
    observer.observe(mapContainerRef.current);
    return () => observer.disconnect();
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = [gpsTelemetry.latitude || 29.5892, gpsTelemetry.longitude || 79.6467];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 16,
      minZoom: 2,
      maxZoom: 22,
      zoomControl: false, // custom placed zoom control
      attributionControl: false,
    });

    // Custom attribution control bottom right
    L.control.attribution({ position: 'bottomright', prefix: 'WGS84 (EPSG:4326)' }).addTo(map);

    // Initial tile layer
    const baseConfig = BASEMAP_URLS[currentBasemap];
    const tileLayer = L.tileLayer(baseConfig.url, {
      attribution: baseConfig.attribution,
      maxZoom: baseConfig.maxZoom,
      maxNativeZoom: baseConfig.maxNativeZoom,
      subdomains: baseConfig.subdomains || 'abc',
    }).addTo(map);
    baseTileLayerRef.current = tileLayer;

    // Feature and GPS Layer Groups
    const vectorGroup = L.featureGroup().addTo(map);
    const drawingGroup = L.layerGroup().addTo(map);
    const gpsGroup = L.layerGroup().addTo(map);

    vectorLayerGroupRef.current = vectorGroup;
    drawingLayerGroupRef.current = drawingGroup;
    gpsMarkerGroupRef.current = gpsGroup;

    mapRef.current = map;

    // Map click handler for drawing
    map.on('click', (e: L.LeafletMouseEvent) => {
      // User tapped map -> add vertex if currently drawing manually
      const lng = Number(e.latlng.lng.toFixed(7));
      const lat = Number(e.latlng.lat.toFixed(7));
      // Dispatch via window event or callback
      const customEvent = new CustomEvent('geofield_map_tap', { detail: { lat, lng } });
      window.dispatchEvent(customEvent);
    });

    // Disable follow GPS when user manually drags map
    map.on('dragstart', () => {
      setUserFollowsGps(false);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Listen for custom tap events when drawing
  useEffect(() => {
    const handleTap = (e: any) => {
      if (activeGeometryDrawing && !isRecordingTrack) {
        const { lat, lng } = e.detail;
        onAddDrawingCoordinate([lng, lat]);
      }
    };
    window.addEventListener('geofield_map_tap', handleTap);
    return () => window.removeEventListener('geofield_map_tap', handleTap);
  }, [activeGeometryDrawing, isRecordingTrack, onAddDrawingCoordinate]);

  // Handle Basemap Switch
  const switchBasemap = useCallback(
    (type: BasemapType) => {
      if (!mapRef.current) return;
      if (baseTileLayerRef.current) {
        mapRef.current.removeLayer(baseTileLayerRef.current);
      }
      const baseConfig = BASEMAP_URLS[type];
      const newLayer = L.tileLayer(baseConfig.url, {
        attribution: baseConfig.attribution,
        maxZoom: baseConfig.maxZoom,
        maxNativeZoom: baseConfig.maxNativeZoom,
        subdomains: baseConfig.subdomains || 'abc',
      }).addTo(mapRef.current);
      baseTileLayerRef.current = newLayer;
      setCurrentBasemap(type);
      setShowBasemapPicker(false);
    },
    []
  );

  // Recenter to GPS position and acquire real-time device location
  const centerOnGps = useCallback(async () => {
    setIsLocatingGps(true);
    try {
      if (onLocateCurrentGps) {
        const coords = await onLocateCurrentGps();
        if (coords && mapRef.current) {
          const [lng, lat] = coords;
          mapRef.current.flyTo([lat, lng], 17, {
            animate: true,
            duration: 0.8,
          });
          setUserFollowsGps(true);
          return;
        }
      }
    } catch {
      // Fallback to existing GPS telemetry
    } finally {
      setIsLocatingGps(false);
    }

    if (mapRef.current) {
      mapRef.current.flyTo([gpsTelemetry.latitude, gpsTelemetry.longitude], 17, {
        animate: true,
        duration: 0.8,
      });
      setUserFollowsGps(true);
    }
  }, [gpsTelemetry, onLocateCurrentGps]);

  // Handle target zoom feature changes
  useEffect(() => {
    if (!targetZoomFeature || !mapRef.current) return;

    if (targetZoomFeature.geometry.type === 'Point') {
      const [lng, lat] = targetZoomFeature.geometry.coordinates as number[];
      mapRef.current.flyTo([lat, lng], 18, { animate: true, duration: 1 });
    } else if (targetZoomFeature.geometry.type === 'LineString') {
      const coords = targetZoomFeature.geometry.coordinates as number[][];
      const bounds = L.latLngBounds(coords.map((c) => [c[1], c[0]]));
      mapRef.current.fitBounds(bounds, { padding: [40, 40], animate: true });
    } else if (targetZoomFeature.geometry.type === 'Polygon') {
      const rings = targetZoomFeature.geometry.coordinates as number[][][];
      if (rings && rings[0]) {
        const bounds = L.latLngBounds(rings[0].map((c) => [c[1], c[0]]));
        mapRef.current.fitBounds(bounds, { padding: [40, 40], animate: true });
      }
    }
    setUserFollowsGps(false);
  }, [targetZoomFeature]);

  // Render Saved Features (Points, Lines, Polygons)
  useEffect(() => {
    if (!vectorLayerGroupRef.current) return;
    const group = vectorLayerGroupRef.current;
    group.clearLayers();

    const pointsLayerConfig = layers.find((l) => l.id === 'points');
    const linesLayerConfig = layers.find((l) => l.id === 'lines');
    const polyLayerConfig = layers.find((l) => l.id === 'polygons');

    features.forEach((feature) => {
      const geom = feature.geometry;
      const props = feature.properties;

      if (geom.type === 'Point' && pointsLayerConfig?.visible !== false) {
        const [lng, lat] = geom.coordinates as number[];
        const marker = L.circleMarker([lat, lng], {
          radius: 9,
          fillColor: '#3b82f6',
          color: '#ffffff',
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.9,
        });

        marker.on('click', () => {
          onSelectFeature(feature);
        });

        // Tooltip
        marker.bindTooltip(
          `<div class="text-xs font-bold">${props.name}</div><div class="text-[10px] opacity-80">${props.category}</div>`,
          { direction: 'top', offset: [0, -10] }
        );

        marker.addTo(group);
      } else if (geom.type === 'LineString' && linesLayerConfig?.visible !== false) {
        const coords = geom.coordinates as number[][];
        const latLngs = coords.map((c) => [c[1], c[0]] as [number, number]);

        const polyline = L.polyline(latLngs, {
          color: '#10b981',
          weight: 4.5,
          opacity: 0.9,
          lineJoin: 'round',
          lineCap: 'round',
        });

        polyline.on('click', () => {
          onSelectFeature(feature);
        });

        polyline.bindTooltip(
          `<div class="text-xs font-bold">${props.name}</div><div class="text-[10px] opacity-80">${formatDistance(props.calculatedLength || 0)}</div>`,
          { sticky: true }
        );

        polyline.addTo(group);
      } else if (geom.type === 'Polygon' && polyLayerConfig?.visible !== false) {
        const rings = geom.coordinates as number[][][];
        if (rings && rings[0]) {
          const latLngs = rings[0].map((c) => [c[1], c[0]] as [number, number]);

          const polygon = L.polygon(latLngs, {
            color: '#8b5cf6',
            fillColor: '#a78bfa',
            weight: 3,
            opacity: 0.9,
            fillOpacity: 0.28,
          });

          polygon.on('click', () => {
            onSelectFeature(feature);
          });

          const areaFormatted = formatArea(props.calculatedArea || 0);
          polygon.bindTooltip(
            `<div class="text-xs font-bold">${props.name}</div><div class="text-[10px] opacity-80">${areaFormatted.primary}</div>`,
            { sticky: true }
          );

          polygon.addTo(group);
        }
      }
    });
  }, [features, layers, onSelectFeature]);

  // Render GPS Position Marker & Accuracy Circle
  useEffect(() => {
    if (!gpsMarkerGroupRef.current) return;
    const group = gpsMarkerGroupRef.current;
    group.clearLayers();

    const { latitude, longitude, accuracy, heading } = gpsTelemetry;
    if (!latitude || !longitude) return;

    // Accuracy circle
    if (accuracy && accuracy > 0) {
      const accuracyCircle = L.circle([latitude, longitude], {
        radius: accuracy,
        color: '#3b82f6',
        fillColor: '#3b82f6',
        fillOpacity: 0.12,
        weight: 1,
        dashArray: '4, 4',
      });
      accuracyCircle.addTo(group);
    }

    // Heading cone (if heading is available)
    if (heading !== null && heading !== undefined) {
      const headingRad = (heading * Math.PI) / 180;
      const coneDist = Math.max(15, (accuracy || 10) * 1.5);
      const tipLat = latitude + (Math.cos(headingRad) * coneDist) / 111111;
      const tipLng = longitude + (Math.sin(headingRad) * coneDist) / (111111 * Math.cos((latitude * Math.PI) / 180));

      const headingLine = L.polyline(
        [
          [latitude, longitude],
          [tipLat, tipLng],
        ],
        {
          color: '#60a5fa',
          weight: 3,
          opacity: 0.8,
        }
      );
      headingLine.addTo(group);
    }

    // Main pulsing GPS dot
    const gpsIcon = L.divIcon({
      className: 'gps-marker-container',
      html: `<div class="relative flex items-center justify-center w-6 h-6">
        <div class="absolute w-6 h-6 rounded-full bg-blue-500/40 animate-ping"></div>
        <div class="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-md shadow-blue-500/50"></div>
      </div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const gpsMarker = L.marker([latitude, longitude], { icon: gpsIcon });
    gpsMarker.addTo(group);

    // If following GPS, pan smoothly
    if (userFollowsGps && mapRef.current) {
      mapRef.current.panTo([latitude, longitude], { animate: true, duration: 0.4 });
    }
  }, [gpsTelemetry, userFollowsGps]);

  // Render Active Drawing Coordinates or Recorded GPS Track
  useEffect(() => {
    if (!drawingLayerGroupRef.current) return;
    const group = drawingLayerGroupRef.current;
    group.clearLayers();

    // 1. If actively recording track via GPS
    if (isRecordingTrack && recordedTrack.length > 0) {
      const trackLatLngs = recordedTrack.map((c) => [c[1], c[0]] as [number, number]);

      if (activeGeometryDrawing === 'Polygon' && trackLatLngs.length >= 3) {
        L.polygon(trackLatLngs, {
          color: '#f59e0b',
          fillColor: '#fbbf24',
          fillOpacity: 0.35,
          weight: 3.5,
          dashArray: '6, 6',
        }).addTo(group);
      } else {
        L.polyline(trackLatLngs, {
          color: '#f59e0b',
          weight: 4.5,
          opacity: 0.95,
        }).addTo(group);
      }

      // Vertex markers
      trackLatLngs.forEach((latLng, i) => {
        if (i === 0 || i === trackLatLngs.length - 1 || i % 5 === 0) {
          L.circleMarker(latLng, {
            radius: 4,
            fillColor: '#f59e0b',
            color: '#ffffff',
            weight: 1.5,
            fillOpacity: 1,
          }).addTo(group);
        }
      });
    }

    // 2. If manually drawing coordinates
    if (activeGeometryDrawing && drawingCoordinates.length > 0) {
      const drawLatLngs = drawingCoordinates.map((c) => [c[1], c[0]] as [number, number]);

      if (activeGeometryDrawing === 'Point') {
        L.circleMarker(drawLatLngs[0], {
          radius: 11,
          fillColor: '#ef4444',
          color: '#ffffff',
          weight: 3,
          fillOpacity: 1,
        }).addTo(group);
      } else if (activeGeometryDrawing === 'LineString') {
        L.polyline(drawLatLngs, {
          color: '#ef4444',
          weight: 4,
          opacity: 0.95,
          dashArray: '6, 6',
        }).addTo(group);

        drawLatLngs.forEach((latLng, i) => {
          L.circleMarker(latLng, {
            radius: 6,
            fillColor: i === 0 ? '#10b981' : '#ef4444',
            color: '#ffffff',
            weight: 2,
            fillOpacity: 1,
          }).addTo(group);
        });
      } else if (activeGeometryDrawing === 'Polygon') {
        if (drawLatLngs.length >= 3) {
          L.polygon(drawLatLngs, {
            color: '#ec4899',
            fillColor: '#f472b6',
            fillOpacity: 0.35,
            weight: 3,
          }).addTo(group);
        } else {
          L.polyline(drawLatLngs, {
            color: '#ec4899',
            weight: 3,
            dashArray: '6, 6',
          }).addTo(group);
        }

        drawLatLngs.forEach((latLng, i) => {
          L.circleMarker(latLng, {
            radius: 6,
            fillColor: i === 0 ? '#10b981' : '#ec4899',
            color: '#ffffff',
            weight: 2,
            fillOpacity: 1,
          }).addTo(group);
        });
      }
    }
  }, [activeGeometryDrawing, drawingCoordinates, isRecordingTrack, recordedTrack]);

  // Compute live drawing metrics (Area / Length)
  const getLiveDrawingMetrics = () => {
    const coords = isRecordingTrack ? recordedTrack : drawingCoordinates;
    if (activeGeometryDrawing === 'LineString' && coords.length >= 2) {
      const len = calculateLineLength(coords);
      return { label: 'Length', value: formatDistance(len), count: coords.length };
    }
    if (activeGeometryDrawing === 'Polygon' && coords.length >= 3) {
      const area = calculatePolygonArea(coords);
      const perim = calculatePolygonPerimeter(coords);
      const areaFmt = formatArea(area);
      return {
        label: 'Area',
        value: areaFmt.primary,
        subValue: `Perim: ${formatDistance(perim)}`,
        count: coords.length,
      };
    }
    return null;
  };

  const liveMetrics = getLiveDrawingMetrics();

  return (
    <div className="relative w-full h-full flex-1 overflow-hidden select-none">
      {/* Leaflet Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Basemap Picker Menu */}
      {showBasemapPicker && (
        <div className="absolute top-4 right-4 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-2xl p-2 shadow-2xl w-48 text-xs animate-in fade-in zoom-in-95 duration-150">
          <div className="px-2 py-1.5 font-bold text-slate-800 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span>Base Layers</span>
            <button onClick={() => setShowBasemapPicker(false)} className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-1 space-y-1">
            {(Object.keys(BASEMAP_URLS) as BasemapType[]).map((key) => {
              const b = BASEMAP_URLS[key];
              const isSelected = currentBasemap === key;
              return (
                <button
                  key={key}
                  onClick={() => switchBasemap(key)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-600/15 dark:bg-blue-600/30 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/40'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{b.name}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Top Floating Action HUD */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
        {/* Basemap Toggle Button */}
        <button
          onClick={() => setShowBasemapPicker((prev) => !prev)}
          className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
          title="Switch Basemap (Satellite, Topo, OSM, Dark)"
        >
          <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </button>

        {/* Center to My GPS */}
        <button
          onClick={centerOnGps}
          disabled={isLocatingGps}
          className={`w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border shadow-lg flex items-center justify-center transition-all ${
            isLocatingGps
              ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-500/20 ring-2 ring-blue-500/30'
              : userFollowsGps
              ? 'border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-500/10'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Get Current Location & Center GPS"
        >
          <Crosshair
            className={`w-5 h-5 transition-transform ${
              isLocatingGps ? 'animate-spin text-blue-600 dark:text-blue-400' : userFollowsGps ? 'animate-pulse' : ''
            }`}
          />
        </button>

        {/* Zoom Controls */}
        <div className="flex flex-col bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden">
          <button
            onClick={() => mapRef.current?.zoomIn()}
            className="w-10 h-9 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 font-bold text-lg border-b border-slate-200 dark:border-slate-800"
            title="Zoom In"
          >
            +
          </button>
          <button
            onClick={() => mapRef.current?.zoomOut()}
            className="w-10 h-9 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 font-bold text-lg"
            title="Zoom Out"
          >
            -
          </button>
        </div>
      </div>

      {/* Drawing Mode Active Banner & Controls HUD */}
      {activeGeometryDrawing && (
        <div className="absolute top-4 left-16 right-4 md:left-20 md:right-20 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-blue-500/50 rounded-2xl p-3 shadow-2xl flex flex-wrap items-center justify-between gap-2 animate-in slide-in-from-top-4 transition-colors">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-ping"></span>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>Collecting {activeGeometryDrawing}</span>
                {isRecordingTrack ? (
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-mono border border-amber-500/30">
                    GPS Track Mode
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-blue-500/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[10px] font-mono border border-blue-500/30">
                    Tap Map to Add Vertices
                  </span>
                )}
              </div>
              {liveMetrics ? (
                <div className="text-[11px] text-slate-700 dark:text-slate-300 font-mono flex items-center gap-2">
                  <span>
                    {liveMetrics.label}: <strong className="text-blue-600 dark:text-blue-400">{liveMetrics.value}</strong>
                  </span>
                  {liveMetrics.subValue && <span>({liveMetrics.subValue})</span>}
                  <span>• {liveMetrics.count} pts</span>
                </div>
              ) : (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeGeometryDrawing === 'Point'
                    ? 'Tap on map or drop at GPS'
                    : `Tap map to add at least ${activeGeometryDrawing === 'LineString' ? '2' : '3'} vertices`}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons: Undo, Cancel, Finish */}
          <div className="flex items-center gap-1.5 ml-auto">
            {!isRecordingTrack && drawingCoordinates.length > 0 && (
              <button
                onClick={onUndoDrawingCoordinate}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1 transition-colors"
                title="Undo last vertex"
              >
                <Undo className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Undo</span>
              </button>
            )}

            <button
              onClick={onCancelDrawing}
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 hover:bg-rose-500/25 dark:hover:bg-rose-500/30 border border-rose-500/30 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-1 transition-colors"
              title="Cancel feature collection"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>

            <button
              onClick={onFinishDrawing}
              disabled={
                isRecordingTrack
                  ? recordedTrack.length < (activeGeometryDrawing === 'Polygon' ? 3 : 2)
                  : drawingCoordinates.length <
                    (activeGeometryDrawing === 'Point' ? 1 : activeGeometryDrawing === 'LineString' ? 2 : 3)
              }
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition-all"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Save Feature</span>
            </button>
          </div>
        </div>
      )}

      {/* Coordinate & Elevation Status Bar at bottom right */}
      <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
        <div className="bg-white/85 dark:bg-slate-900/80 backdrop-blur-sm border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1 text-[10px] font-mono text-slate-600 dark:text-slate-400 flex items-center gap-2 shadow-sm">
          <span>{gpsTelemetry.latitude.toFixed(5)}°N, {gpsTelemetry.longitude.toFixed(5)}°E</span>
          <span>•</span>
          <span>Alt: {gpsTelemetry.altitude ? `${Math.round(gpsTelemetry.altitude)}m` : 'N/A'}</span>
          <span>•</span>
          <span>EPSG:4326</span>
        </div>
      </div>
    </div>
  );
};
