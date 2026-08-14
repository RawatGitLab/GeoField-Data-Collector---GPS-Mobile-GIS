import React, { useState, useEffect } from 'react';
import { GpsTelemetry } from '../types/gis';
import {
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Footprints,
  Car,
  Play,
  Pause,
  X,
  MapPin,
} from 'lucide-react';

interface GpsSimulatorPanelProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: GpsTelemetry;
  onWalkStep: (deltaBearingDeg: number, stepMeters?: number) => void;
  onSetPosition: (lat: number, lng: number) => void;
  isRecordingTrack: boolean;
}

const PRESET_WAYPOINTS = [
  { name: 'Naula Spring Basin', lat: 29.5892, lng: 79.6467 },
  { name: 'Ridge Peak Benchmark', lat: 29.5945, lng: 79.6512 },
  { name: 'Rain Gauge Tower', lat: 29.5841, lng: 79.6421 },
  { name: 'Valley Forest Clearing', lat: 29.5910, lng: 79.6480 },
];

export const GpsSimulatorPanel: React.FC<GpsSimulatorPanelProps> = ({
  isOpen,
  onClose,
  telemetry,
  onWalkStep,
  onSetPosition,
  isRecordingTrack,
}) => {
  const [autoWalk, setAutoWalk] = useState<boolean>(false);
  const [stepSize, setStepSize] = useState<number>(4); // 4 meters per step
  const [mode, setMode] = useState<'walk' | 'drive'>('walk');

  // Auto walk loop
  useEffect(() => {
    if (!autoWalk) return;
    const interval = setInterval(() => {
      onWalkStep((Math.random() - 0.5) * 15, mode === 'walk' ? 4 : 15);
    }, 1000);
    return () => clearInterval(interval);
  }, [autoWalk, mode, onWalkStep]);

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-4 z-40 sm:w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-purple-500/40 rounded-3xl p-4 shadow-2xl space-y-3 select-none animate-in slide-in-from-bottom-5 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-purple-600 dark:text-purple-400 animate-spin" />
          <span className="text-xs font-bold text-slate-900 dark:text-white">Field GPS Simulator</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
        <button
          onClick={() => {
            setMode('walk');
            setStepSize(4);
          }}
          className={`flex items-center justify-center gap-1 py-1 rounded-lg transition-colors ${
            mode === 'walk' ? 'bg-purple-600 text-white font-bold shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Footprints className="w-3.5 h-3.5" />
          <span>Walk (4m)</span>
        </button>

        <button
          onClick={() => {
            setMode('drive');
            setStepSize(15);
          }}
          className={`flex items-center justify-center gap-1 py-1 rounded-lg transition-colors ${
            mode === 'drive' ? 'bg-purple-600 text-white font-bold shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Car className="w-3.5 h-3.5" />
          <span>Survey Drive</span>
        </button>
      </div>

      {/* D-Pad Directional Controls */}
      <div className="flex flex-col items-center gap-1 py-1">
        <button
          onClick={() => onWalkStep(0, stepSize)}
          className="w-12 h-10 rounded-xl bg-slate-100 hover:bg-purple-600 hover:text-white dark:bg-slate-800 dark:hover:bg-purple-600 active:scale-90 text-slate-800 dark:text-white flex items-center justify-center border border-slate-300 dark:border-slate-700 shadow transition-colors"
          title="Walk North (0°)"
        >
          <ArrowUp className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onWalkStep(-90, stepSize)}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-purple-600 hover:text-white dark:bg-slate-800 dark:hover:bg-purple-600 active:scale-90 text-slate-800 dark:text-white flex items-center justify-center border border-slate-300 dark:border-slate-700 shadow transition-colors"
            title="Walk West (270°)"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            onClick={() => setAutoWalk((prev) => !prev)}
            className={`w-12 h-10 rounded-xl flex items-center justify-center font-bold text-xs shadow transition-colors ${
              autoWalk ? 'bg-amber-600 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-slate-300 dark:border-slate-700'
            }`}
            title="Toggle Continuous Survey Walking"
          >
            {autoWalk ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            onClick={() => onWalkStep(90, stepSize)}
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-purple-600 hover:text-white dark:bg-slate-800 dark:hover:bg-purple-600 active:scale-90 text-slate-800 dark:text-white flex items-center justify-center border border-slate-300 dark:border-slate-700 shadow transition-colors"
            title="Walk East (90°)"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <button
          onClick={() => onWalkStep(180, stepSize)}
          className="w-12 h-10 rounded-xl bg-slate-100 hover:bg-purple-600 hover:text-white dark:bg-slate-800 dark:hover:bg-purple-600 active:scale-90 text-slate-800 dark:text-white flex items-center justify-center border border-slate-300 dark:border-slate-700 shadow transition-colors"
          title="Walk South (180°)"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      </div>

      {/* Preset Locations Quick Jump */}
      <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-slate-800">
        <div className="text-[10px] uppercase font-semibold text-slate-500 dark:text-slate-400">Quick Jump Waypoints</div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESET_WAYPOINTS.map((wp) => (
            <button
              key={wp.name}
              onClick={() => onSetPosition(wp.lat, wp.lng)}
              className="px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-700 dark:text-slate-300 font-medium truncate text-left transition-colors"
            >
              {wp.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
