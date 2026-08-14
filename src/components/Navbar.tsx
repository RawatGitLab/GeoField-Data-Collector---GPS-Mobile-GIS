import React from 'react';
import {
  Navigation,
  Wifi,
  WifiOff,
  RefreshCw,
  Layers,
  Compass,
  PlayCircle,
  StopCircle,
  User,
  Shield,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import { GpsTelemetry, GpsStatus, UserProfile } from '../types/gis';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  gpsTelemetry: GpsTelemetry;
  gpsStatus: GpsStatus;
  onRefreshGps: () => void;
  isOnline: boolean;
  pendingSyncCount: number;
  isSyncing: boolean;
  onSync: () => void;
  isSimulated: boolean;
  onToggleSimulator: () => void;
  onOpenLayers: () => void;
  onOpenProfile: () => void;
  currentUser: UserProfile;
}

export const Navbar: React.FC<NavbarProps> = ({
  gpsTelemetry,
  gpsStatus,
  onRefreshGps,
  isOnline,
  pendingSyncCount,
  isSyncing,
  onSync,
  isSimulated,
  onToggleSimulator,
  onOpenLayers,
  onOpenProfile,
  currentUser,
}) => {
  const getGpsStatusBadge = () => {
    switch (gpsStatus) {
      case 'active':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
            <span>GPS ±{gpsTelemetry.accuracy}m</span>
          </div>
        );
      case 'poor_accuracy':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-medium">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>±{gpsTelemetry.accuracy}m (Weak)</span>
          </div>
        );
      case 'searching':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 dark:bg-blue-500/20 border border-blue-500/30 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 text-xs font-medium">
            <RefreshCw className="w-3 h-3 text-blue-500 dark:text-blue-400 animate-spin" />
            <span>Acquiring GPS...</span>
          </div>
        );
      case 'simulated':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/15 dark:bg-purple-500/20 border border-purple-500/30 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-xs font-medium">
            <Compass className="w-3 h-3 text-purple-500 dark:text-purple-400" />
            <span>Simulated GPS</span>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 dark:bg-rose-500/20 border border-rose-500/30 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-medium">
            <AlertTriangle className="w-3 h-3 text-rose-500 dark:text-rose-400" />
            <span>GPS Offline</span>
          </div>
        );
    }
  };

  return (
    <header className="h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 md:px-5 flex items-center justify-between z-30 shrink-0 select-none transition-colors">
      {/* Left: App Logo & Title */}
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold">
          <Navigation className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white font-mono">GeoField</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/15 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 font-semibold border border-blue-500/30">
              QGIS WGS84
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">Mobile GPS GIS Collector</p>
        </div>
      </div>

      {/* Center: GPS Status Pill */}
      <div className="flex items-center gap-2">
        <button
          onClick={onRefreshGps}
          title="Click to refresh GPS fix"
          className="hover:scale-105 transition-transform"
        >
          {getGpsStatusBadge()}
        </button>

        {/* Sync Status Badge */}
        {pendingSyncCount > 0 ? (
          <button
            onClick={onSync}
            disabled={isSyncing}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-medium hover:bg-amber-500/25 dark:hover:bg-amber-500/30 transition-colors"
            title={`${pendingSyncCount} feature(s) queued offline. Click to sync.`}
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{pendingSyncCount} offline</span>
          </button>
        ) : (
          <div className="hidden md:flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-medium">
            {isOnline ? (
              <Wifi className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
            ) : (
              <WifiOff className="w-3 h-3 text-amber-500 dark:text-amber-400" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>
        )}
      </div>

      {/* Right Controls: ThemeToggle, Simulator, Layers, Profile */}
      <div className="flex items-center gap-1.5 md:gap-2">
        {/* Theme Toggle Button */}
        <ThemeToggle />

        {/* GPS Simulator Toggle */}
        <button
          onClick={onToggleSimulator}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
            isSimulated
              ? 'bg-purple-600/20 dark:bg-purple-600/30 border border-purple-500/40 dark:border-purple-500/50 text-purple-700 dark:text-purple-200'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
          title="Toggle GPS Walk Simulator (ideal for indoor testing)"
        >
          {isSimulated ? (
            <>
              <StopCircle className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="hidden sm:inline">Sim Running</span>
            </>
          ) : (
            <>
              <PlayCircle className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden sm:inline">GPS Sim</span>
            </>
          )}
        </button>

        {/* Layers Button */}
        <button
          onClick={onOpenLayers}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          title="Map Layers & Basemaps"
        >
          <Layers className="w-4 h-4 text-slate-600 dark:text-slate-300" />
        </button>

        {/* Profile Button */}
        <button
          onClick={onOpenProfile}
          className="flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          title="Switch surveyor role / settings"
        >
          <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white uppercase">
            {currentUser.name.charAt(0)}
          </div>
          <span className="text-xs font-medium hidden md:inline truncate max-w-[80px]">
            {currentUser.name.split(' ')[0]}
          </span>
        </button>
      </div>
    </header>
  );
};

