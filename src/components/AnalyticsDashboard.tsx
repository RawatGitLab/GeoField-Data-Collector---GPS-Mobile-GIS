import React from 'react';
import { GisStats, GisFeature } from '../types/gis';
import {
  BarChart3,
  MapPin,
  Spline,
  Hexagon,
  Layers,
  Activity,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  Share2,
  TrendingUp,
} from 'lucide-react';

interface AnalyticsDashboardProps {
  stats: GisStats;
  features: GisFeature[];
  onOpenExport: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  stats,
  features,
  onOpenExport,
}) => {
  const categoryEntries = Object.entries(stats.categories).sort(
    (a, b) => Number(b[1]) - Number(a[1])
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-y-auto p-4 sm:p-6 space-y-5 select-none transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">GIS Survey Analytics</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Spatial telemetry and data metrics breakdown</p>
        </div>
        <button
          onClick={onOpenExport}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all"
        >
          <Download className="w-4 h-4" />
          <span>Export GIS Data</span>
        </button>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Features */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm dark:shadow-md">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Total Features</span>
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">{stats.totalFeatures}</div>
          <div className="text-[11px] text-slate-500">Across all geometry layers</div>
        </div>

        {/* Total Polygon Area */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm dark:shadow-md">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Surveyed Area</span>
            <Hexagon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400">
            {stats.totalAreaHectares.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-600 dark:text-slate-300">ha</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {(stats.totalAreaM2 / 1000000).toFixed(3)} km² total
          </div>
        </div>

        {/* Total Line Distance */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm dark:shadow-md">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Total Distance</span>
            <Spline className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {stats.totalDistanceKm.toFixed(2)}{' '}
            <span className="text-sm font-normal text-slate-600 dark:text-slate-300">km</span>
          </div>
          <div className="text-[11px] text-slate-500">Linear tracks & infrastructure</div>
        </div>

        {/* Sync Status */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm dark:shadow-md">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <span>Sync Health</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {stats.syncedCount}/{stats.totalFeatures}
          </div>
          <div className="text-[11px] text-slate-500">
            {stats.pendingSyncCount === 0 ? 'All records cloud synchronized' : `${stats.pendingSyncCount} queued offline`}
          </div>
        </div>
      </div>

      {/* Geometry Breakdown Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Points */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm dark:shadow-md">
          <div className="p-3 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Point Features</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">{stats.pointCount}</div>
            <div className="text-[11px] text-slate-500">Wells, markers, telemetry</div>
          </div>
        </div>

        {/* Lines */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm dark:shadow-md">
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
            <Spline className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Line Features</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">{stats.lineCount}</div>
            <div className="text-[11px] text-slate-500">Paths, roads, pipelines</div>
          </div>
        </div>

        {/* Polygons */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-sm dark:shadow-md">
          <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400">
            <Hexagon className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Polygon Features</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">{stats.polygonCount}</div>
            <div className="text-[11px] text-slate-500">Parcels, forest reserves</div>
          </div>
        </div>
      </div>

      {/* Category Breakdown Progress Bars */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm dark:shadow-md">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">Spatial Category Distribution</h2>

        <div className="space-y-3">
          {categoryEntries.map(([cat, count]) => {
            const countNum = Number(count);
            const pct = stats.totalFeatures > 0 ? (countNum / stats.totalFeatures) * 100 : 0;
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{cat}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    {countNum} ({pct.toFixed(0)}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-950 overflow-hidden border border-slate-200 dark:border-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                    style={{ width: `${Math.max(5, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CRS and Compatibility Card */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm dark:shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-slate-900 dark:text-white">Coordinate Reference System</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-700 dark:text-blue-300 font-mono text-xs font-bold border border-blue-500/30">
              EPSG:4326 (WGS 84)
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Data is strictly recorded with WGS 84 ellipsoidal geometry and full dBASE III DBF attributes ready for QGIS 3.x and ArcGIS Pro.
          </p>
        </div>

        <button
          onClick={onOpenExport}
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold shrink-0 transition-colors"
        >
          Configure Export Package
        </button>
      </div>
    </div>
  );
};
