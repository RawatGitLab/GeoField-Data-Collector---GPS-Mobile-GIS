import React, { useState } from 'react';
import {
  GpsTelemetry,
  GpsStatus,
} from '../types/gis';
import { toDms } from '../utils/geoCalculations';
import {
  Compass,
  Navigation,
  Activity,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Radio,
} from 'lucide-react';

interface GpsStatusCardProps {
  telemetry: GpsTelemetry;
  status: GpsStatus;
  onRefresh: () => void;
}

export const GpsStatusCard: React.FC<GpsStatusCardProps> = ({
  telemetry,
  status,
  onRefresh,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const copyCoordinates = () => {
    const text = `${telemetry.latitude.toFixed(6)}, ${telemetry.longitude.toFixed(6)}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const dmsLat = toDms(telemetry.latitude, true);
  const dmsLng = toDms(telemetry.longitude, false);

  const getAccuracyColor = (acc: number) => {
    if (acc <= 5) return 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    if (acc <= 15) return 'text-blue-700 dark:text-blue-400 bg-blue-500/10 border-blue-500/30';
    return 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/30';
  };

  return (
    <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xl select-none transition-all">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">GPS Live Telemetry</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
            WGS 84
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onRefresh}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
            title="Reacquire GPS Fix"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsExpanded((prev) => !prev)}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
            title={isExpanded ? 'Collapse' : 'Expand details'}
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Coordinate Grid */}
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl border border-slate-200 dark:border-slate-800/80">
          <div className="text-[10px] text-slate-500 uppercase font-sans font-semibold">Latitude</div>
          <div className="text-slate-900 dark:text-slate-100 font-bold text-sm truncate">{telemetry.latitude.toFixed(6)}°</div>
          {isExpanded && <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">{dmsLat}</div>}
        </div>

        <div className="bg-slate-50 dark:bg-slate-950/60 p-2 rounded-xl border border-slate-200 dark:border-slate-800/80">
          <div className="text-[10px] text-slate-500 uppercase font-sans font-semibold">Longitude</div>
          <div className="text-slate-900 dark:text-slate-100 font-bold text-sm truncate">{telemetry.longitude.toFixed(6)}°</div>
          {isExpanded && <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">{dmsLng}</div>}
        </div>
      </div>

      {/* Metrics Row: Accuracy, Altitude, Speed, Heading */}
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-xs">
        <div className={`p-1.5 rounded-xl border ${getAccuracyColor(telemetry.accuracy)}`}>
          <div className="text-[9px] uppercase font-sans opacity-70">Accuracy</div>
          <div className="font-bold font-mono">±{telemetry.accuracy}m</div>
        </div>

        <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
          <div className="text-[9px] uppercase font-sans text-slate-500">Altitude</div>
          <div className="font-bold font-mono">
            {telemetry.altitude !== null ? `${Math.round(telemetry.altitude)}m` : 'N/A'}
          </div>
        </div>

        <div className="p-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
          <div className="text-[9px] uppercase font-sans text-slate-500">Speed</div>
          <div className="font-bold font-mono">
            {telemetry.speed !== null ? `${telemetry.speed.toFixed(1)} km/h` : '0 km/h'}
          </div>
        </div>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Heading Bearing:</span>
            </div>
            <span className="font-mono text-slate-900 dark:text-slate-200 font-bold">
              {telemetry.heading !== null ? `${Math.round(telemetry.heading)}°` : 'N/A'}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <span>Fix Timestamp:</span>
            <span className="font-mono text-slate-700 dark:text-slate-300 text-[10px]">
              {new Date(telemetry.timestamp).toLocaleTimeString()}
            </span>
          </div>

          {telemetry.accuracy > 15 && (
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>GPS accuracy is low. Move to an open area with clear sky view for survey precision.</span>
            </div>
          )}

          <button
            onClick={copyCoordinates}
            className="w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-medium flex items-center justify-center gap-1.5 text-xs transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Coordinates Copied' : 'Copy Coordinates (DD)'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
