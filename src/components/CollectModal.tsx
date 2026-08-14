import React from 'react';
import { GeometryType, GpsTelemetry } from '../types/gis';
import {
  MapPin,
  Spline,
  Hexagon,
  Footprints,
  Hand,
  Crosshair,
  X,
  ChevronRight,
  Info,
} from 'lucide-react';

interface CollectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartCollection: (type: GeometryType, mode: 'gps_direct' | 'gps_track' | 'manual') => void;
  gpsTelemetry: GpsTelemetry;
}

export const CollectModal: React.FC<CollectModalProps> = ({
  isOpen,
  onClose,
  onStartCollection,
  gpsTelemetry,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm select-none animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Collect Spatial Feature</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Select geometry type and survey methodology</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Geometry Options */}
        <div className="space-y-3">
          {/* 1. POINT */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2.5 text-blue-600 dark:text-blue-400 font-bold text-sm">
              <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-500/30">
                <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div>Point Geometry</div>
                <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">Wells, markers, trees, assets, poles</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => onStartCollection('Point', 'gps_direct')}
                className="p-2.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 border border-blue-500/30 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Crosshair className="w-4 h-4" />
                <span>Drop at My GPS</span>
              </button>

              <button
                onClick={() => onStartCollection('Point', 'manual')}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Hand className="w-4 h-4" />
                <span>Tap on Map</span>
              </button>
            </div>
          </div>

          {/* 2. LINESTRING */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
                <Spline className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <div>LineString Geometry</div>
                <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">Roads, pipelines, trails, fences, streams</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => onStartCollection('LineString', 'gps_track')}
                className="p-2.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 border border-emerald-500/30 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Footprints className="w-4 h-4" />
                <span>Live GPS Tracking</span>
              </button>

              <button
                onClick={() => onStartCollection('LineString', 'manual')}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Hand className="w-4 h-4" />
                <span>Draw on Map</span>
              </button>
            </div>
          </div>

          {/* 3. POLYGON */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center gap-2.5 text-purple-600 dark:text-purple-400 font-bold text-sm">
              <div className="p-2 rounded-xl bg-purple-500/15 border border-purple-500/30">
                <Hexagon className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <div>Polygon Geometry</div>
                <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">Land parcels, forests, water bodies, zones</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => onStartCollection('Polygon', 'gps_track')}
                className="p-2.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 dark:bg-purple-600/20 dark:hover:bg-purple-600/30 border border-purple-500/30 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Footprints className="w-4 h-4" />
                <span>Walk Boundary (GPS)</span>
              </button>

              <button
                onClick={() => onStartCollection('Polygon', 'manual')}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-98"
              >
                <Hand className="w-4 h-4" />
                <span>Draw Vertices</span>
              </button>
            </div>
          </div>
        </div>

        {/* GPS Info footer */}
        <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>Current GPS Lock: ±{gpsTelemetry.accuracy}m at {gpsTelemetry.latitude.toFixed(4)}°, {gpsTelemetry.longitude.toFixed(4)}°</span>
        </div>
      </div>
    </div>
  );
};
