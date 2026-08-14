import React, { useState, useCallback } from 'react';
import { useGpsTracker } from './hooks/useGpsTracker';
import { useGisFeatures } from './hooks/useGisFeatures';
import { GisFeature, GisGeometry, GeometryType } from './types/gis';
import { ensureClosedRing } from './utils/geoCalculations';

// Components
import { Navbar } from './components/Navbar';
import { BottomNav, ActiveTab } from './components/BottomNav';
import { MapView } from './components/MapView';
import { GpsStatusCard } from './components/GpsStatusCard';
import { CollectModal } from './components/CollectModal';
import { FeatureFormModal } from './components/FeatureFormModal';
import { FeatureList } from './components/FeatureList';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ExportModal } from './components/ExportModal';
import { LayerControlModal } from './components/LayerControlModal';
import { AuthModal } from './components/AuthModal';
import { GpsSimulatorPanel } from './components/GpsSimulatorPanel';
import { FeatureDetailDrawer } from './components/FeatureDetailDrawer';
import { PhotoViewerModal } from './components/PhotoViewerModal';

export default function App() {
  // 1. Hooks
  const gps = useGpsTracker();
  const gis = useGisFeatures();

  // 2. Active View Tab
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');

  // 3. Modals State
  const [showCollectModal, setShowCollectModal] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showLayersModal, setShowLayersModal] = useState<boolean>(false);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showGpsSimulator, setShowGpsSimulator] = useState<boolean>(false);
  const [showGpsDetails, setShowGpsDetails] = useState<boolean>(false);

  // 4. Photo Lightbox
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; caption?: string } | null>(null);

  // 5. Drawing & Geometry Collection State
  const [activeDrawingType, setActiveDrawingType] = useState<GeometryType | null>(null);
  const [drawingCoordinates, setDrawingCoordinates] = useState<number[][]>([]); // [[lng, lat], ...]
  const [formGeometry, setFormGeometry] = useState<GisGeometry | null>(null);
  const [editingFeature, setEditingFeature] = useState<GisFeature | null>(null);
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [targetZoomFeature, setTargetZoomFeature] = useState<GisFeature | null>(null);

  // Start Collection Workflow
  const handleStartCollection = useCallback(
    (type: GeometryType, mode: 'gps_direct' | 'gps_track' | 'manual') => {
      setShowCollectModal(false);
      setActiveTab('map');

      if (type === 'Point') {
        if (mode === 'gps_direct') {
          // Instant Drop at GPS
          const geom: GisGeometry = {
            type: 'Point',
            coordinates: [gps.position.longitude, gps.position.latitude],
          };
          setFormGeometry(geom);
          setEditingFeature(null);
          setShowFormModal(true);
        } else {
          // Manual tap on map
          setActiveDrawingType('Point');
          setDrawingCoordinates([]);
        }
      } else if (type === 'LineString') {
        if (mode === 'gps_track') {
          setActiveDrawingType('LineString');
          gps.startTrackRecording();
        } else {
          setActiveDrawingType('LineString');
          setDrawingCoordinates([]);
        }
      } else if (type === 'Polygon') {
        if (mode === 'gps_track') {
          setActiveDrawingType('Polygon');
          gps.startTrackRecording();
        } else {
          setActiveDrawingType('Polygon');
          setDrawingCoordinates([]);
        }
      }
    },
    [gps]
  );

  // Add vertex during manual drawing
  const handleAddDrawingCoordinate = useCallback(
    (coord: [number, number]) => {
      if (activeDrawingType === 'Point') {
        setDrawingCoordinates([coord]);
        // Open Form immediately for Point
        const geom: GisGeometry = {
          type: 'Point',
          coordinates: coord,
        };
        setFormGeometry(geom);
        setEditingFeature(null);
        setShowFormModal(true);
        setActiveDrawingType(null);
      } else {
        setDrawingCoordinates((prev) => [...prev, coord]);
      }
    },
    [activeDrawingType]
  );

  // Undo vertex
  const handleUndoDrawingCoordinate = useCallback(() => {
    setDrawingCoordinates((prev) => prev.slice(0, -1));
  }, []);

  // Cancel Drawing
  const handleCancelDrawing = useCallback(() => {
    setActiveDrawingType(null);
    setDrawingCoordinates([]);
    if (gps.isRecordingTrack) {
      gps.clearTrack();
    }
  }, [gps]);

  // Finish Drawing and open Attribute Form
  const handleFinishDrawing = useCallback(() => {
    let finalCoords: number[][] = [];

    if (gps.isRecordingTrack) {
      finalCoords = gps.stopTrackRecording();
      gps.clearTrack();
    } else {
      finalCoords = drawingCoordinates;
    }

    if (!activeDrawingType) return;

    let geom: GisGeometry;
    if (activeDrawingType === 'LineString') {
      if (finalCoords.length < 2) return;
      geom = {
        type: 'LineString',
        coordinates: finalCoords,
      };
    } else if (activeDrawingType === 'Polygon') {
      if (finalCoords.length < 3) return;
      // Close polygon ring
      const closed = ensureClosedRing(finalCoords);
      geom = {
        type: 'Polygon',
        coordinates: [closed],
      };
    } else {
      geom = {
        type: 'Point',
        coordinates: finalCoords[0] || [gps.position.longitude, gps.position.latitude],
      };
    }

    setFormGeometry(geom);
    setEditingFeature(null);
    setShowFormModal(true);
    setActiveDrawingType(null);
    setDrawingCoordinates([]);
  }, [activeDrawingType, drawingCoordinates, gps]);

  // Edit existing feature
  const handleEditFeature = useCallback((feature: GisFeature) => {
    setEditingFeature(feature);
    setFormGeometry(feature.geometry);
    setShowFormModal(true);
  }, []);

  // Select and Zoom on map
  const handleSelectAndZoom = useCallback((feature: GisFeature) => {
    setTargetZoomFeature(feature);
    gis.setSelectedFeature(feature);
    setActiveTab('map');
  }, [gis]);

  // Save Feature from form
  const handleSaveFeature = useCallback(
    async (feature: GisFeature) => {
      await gis.saveFeature(feature);
      setShowFormModal(false);
      setEditingFeature(null);
      setFormGeometry(null);
    },
    [gis]
  );

  return (
    <div className="flex flex-col w-full h-[100dvh] max-h-[100dvh] overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans select-none transition-colors">
      {/* 1. Top Navigation Bar */}
      <Navbar
        gpsTelemetry={gps.position}
        gpsStatus={gps.status}
        onRefreshGps={gps.refreshGps}
        isOnline={gis.isOnline}
        pendingSyncCount={gis.pendingSyncCount}
        isSyncing={gis.isSyncing}
        onSync={gis.syncWithServer}
        isSimulated={gps.isSimulated}
        onToggleSimulator={() => {
          gps.toggleSimulation();
          setShowGpsSimulator((prev) => !prev);
        }}
        onOpenLayers={() => setShowLayersModal(true)}
        onOpenProfile={() => setShowAuthModal(true)}
        currentUser={gis.currentUser}
      />

      {/* Sync Notification Banner if present */}
      {gis.syncMessage && (
        <div className="bg-blue-600/90 text-white text-xs px-4 py-1.5 text-center font-medium shadow-md transition-all">
          {gis.syncMessage}
        </div>
      )}

      {/* 2. Main Content Area */}
      <main className="flex-1 relative flex overflow-hidden w-full h-full min-h-0">
        {/* Tab 1: Map View */}
        <div className={`w-full h-full flex flex-col ${activeTab === 'map' ? 'flex' : 'hidden'}`}>
          <MapView
            features={gis.features}
            gpsTelemetry={gps.position}
            activeGeometryDrawing={activeDrawingType}
            drawingCoordinates={drawingCoordinates}
            onAddDrawingCoordinate={handleAddDrawingCoordinate}
            onUndoDrawingCoordinate={handleUndoDrawingCoordinate}
            onCancelDrawing={handleCancelDrawing}
            onFinishDrawing={handleFinishDrawing}
            isRecordingTrack={gps.isRecordingTrack}
            recordedTrack={gps.recordedTrack}
            onSelectFeature={(feat) => gis.setSelectedFeature(feat)}
            layers={gis.layers}
            targetZoomFeature={targetZoomFeature}
            onLocateCurrentGps={gps.locateCurrentPosition}
            isActive={activeTab === 'map'}
          />

          {/* Floating GPS HUD drawer on top-right of map */}
          <div className="absolute bottom-4 right-4 z-20 hidden sm:block max-w-xs">
            <GpsStatusCard
              telemetry={gps.position}
              status={gps.status}
              onRefresh={gps.refreshGps}
            />
          </div>

          {/* Feature Inspection Bottom Drawer */}
          {gis.selectedFeature && (
            <FeatureDetailDrawer
              feature={gis.selectedFeature}
              onClose={() => gis.setSelectedFeature(null)}
              onEdit={handleEditFeature}
              onDelete={gis.removeFeature}
              onViewPhoto={(url, caption) => setLightboxPhoto({ url, caption })}
            />
          )}
        </div>

        {/* Tab 2: Feature Management List */}
        {activeTab === 'features' && (
          <FeatureList
            features={gis.features}
            filteredFeatures={gis.filteredFeatures}
            geometryFilter={gis.geometryFilter}
            setGeometryFilter={gis.setGeometryFilter}
            categoryFilter={gis.categoryFilter}
            setCategoryFilter={gis.setCategoryFilter}
            searchQuery={gis.searchQuery}
            setSearchQuery={gis.setSearchQuery}
            onSelectAndZoom={handleSelectAndZoom}
            onEditFeature={handleEditFeature}
            onDeleteFeature={gis.removeFeature}
            onViewPhoto={(url, caption) => setLightboxPhoto({ url, caption })}
          />
        )}

        {/* Tab 3: Analytics Dashboard */}
        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            stats={gis.stats}
            features={gis.features}
            onOpenExport={() => setShowExportModal(true)}
          />
        )}

        {/* Tab 4: Direct Export */}
        {activeTab === 'export' && (
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 transition-colors">
            <ExportModal
              isOpen={true}
              onClose={() => setActiveTab('map')}
              features={gis.features}
            />
          </div>
        )}
      </main>

      {/* 3. Bottom Mobile Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCollect={() => setShowCollectModal(true)}
        featureCount={gis.features.length}
      />

      {/* Modals & Drawers */}
      <CollectModal
        isOpen={showCollectModal}
        onClose={() => setShowCollectModal(false)}
        onStartCollection={handleStartCollection}
        gpsTelemetry={gps.position}
      />

      {showFormModal && formGeometry && (
        <FeatureFormModal
          isOpen={showFormModal}
          onClose={() => {
            setShowFormModal(false);
            setEditingFeature(null);
            setFormGeometry(null);
          }}
          onSave={handleSaveFeature}
          initialGeometry={formGeometry}
          gpsTelemetry={gps.position}
          existingFeature={editingFeature}
          surveyorName={gis.currentUser.name}
        />
      )}

      {showExportModal && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          features={gis.features}
        />
      )}

      <LayerControlModal
        isOpen={showLayersModal}
        onClose={() => setShowLayersModal(false)}
        layers={gis.layers}
        onToggleLayer={gis.toggleLayer}
        pointCount={gis.stats.pointCount}
        lineCount={gis.stats.lineCount}
        polyCount={gis.stats.polygonCount}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        currentUser={gis.currentUser}
        onUpdateUser={gis.setCurrentUser}
      />

      <GpsSimulatorPanel
        isOpen={showGpsSimulator}
        onClose={() => setShowGpsSimulator(false)}
        telemetry={gps.position}
        onWalkStep={gps.simulateWalkStep}
        onSetPosition={gps.setManualPosition}
        isRecordingTrack={gps.isRecordingTrack}
      />

      <PhotoViewerModal
        photoUrl={lightboxPhoto?.url || null}
        caption={lightboxPhoto?.caption}
        onClose={() => setLightboxPhoto(null)}
      />
    </div>
  );
}
