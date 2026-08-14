import React from 'react';
import { Map, Plus, Database, BarChart3, Download } from 'lucide-react';

export type ActiveTab = 'map' | 'features' | 'analytics' | 'export';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCollect: () => void;
  featureCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenCollect,
  featureCount,
}) => {
  return (
    <nav className="h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 flex items-center justify-around z-30 shrink-0 select-none safe-area-pb transition-colors">
      {/* 1. Map Tab */}
      <button
        onClick={() => onSelectTab('map')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
          activeTab === 'map'
            ? 'text-blue-600 dark:text-blue-400 font-semibold'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Map className="w-5 h-5 mb-0.5" />
        <span className="text-[11px]">Map</span>
      </button>

      {/* 2. Features Tab */}
      <button
        onClick={() => onSelectTab('features')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors relative ${
          activeTab === 'features'
            ? 'text-blue-600 dark:text-blue-400 font-semibold'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Database className="w-5 h-5 mb-0.5" />
        <span className="text-[11px]">Features</span>
        {featureCount > 0 && (
          <span className="absolute top-0.5 right-4 px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300 font-mono border border-slate-300 dark:border-slate-700">
            {featureCount}
          </span>
        )}
      </button>

      {/* Center Action: + ADD FEATURE (Elevated Touch Button) */}
      <div className="flex flex-col items-center justify-center px-2">
        <button
          onClick={onOpenCollect}
          className="w-12 h-12 -mt-5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 shadow-lg shadow-blue-500/30 flex items-center justify-center text-white transition-transform border-2 border-white dark:border-slate-900"
          title="Collect GPS Feature (Point, Line, Polygon)"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mt-0.5">Collect</span>
      </div>

      {/* 4. Analytics Tab */}
      <button
        onClick={() => onSelectTab('analytics')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
          activeTab === 'analytics'
            ? 'text-blue-600 dark:text-blue-400 font-semibold'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <BarChart3 className="w-5 h-5 mb-0.5" />
        <span className="text-[11px]">Analytics</span>
      </button>

      {/* 5. Export Tab */}
      <button
        onClick={() => onSelectTab('export')}
        className={`flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
          activeTab === 'export'
            ? 'text-blue-600 dark:text-blue-400 font-semibold'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <Download className="w-5 h-5 mb-0.5" />
        <span className="text-[11px]">Export</span>
      </button>
    </nav>
  );
};
