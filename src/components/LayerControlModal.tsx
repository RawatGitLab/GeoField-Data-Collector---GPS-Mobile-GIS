import React from 'react';
import { MapLayerConfig } from '../types/gis';
import { Layers, Eye, EyeOff, X, Check, MapPin, Spline, Hexagon, Activity } from 'lucide-react';

interface LayerControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  layers: MapLayerConfig[];
  onToggleLayer: (layerId: string) => void;
  pointCount: number;
  lineCount: number;
  polyCount: number;
}

export const LayerControlModal: React.FC<LayerControlModalProps> = ({
  isOpen,
  onClose,
  layers,
  onToggleLayer,
  pointCount,
  lineCount,
  polyCount,
}) => {
  if (!isOpen) return null;

  const getLayerIcon = (id: string) => {
    switch (id) {
      case 'points':
        return <MapPin className="w-4 h-4 text-blue-400" />;
      case 'lines':
        return <Spline className="w-4 h-4 text-emerald-400" />;
      case 'polygons':
        return <Hexagon className="w-4 h-4 text-purple-400" />;
      default:
        return <Activity className="w-4 h-4 text-amber-400" />;
    }
  };

  const getLayerCount = (id: string) => {
    if (id === 'points') return `${pointCount} pts`;
    if (id === 'lines') return `${lineCount} lines`;
    if (id === 'polygons') return `${polyCount} poly`;
    return 'Active';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm select-none animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4 max-h-[85dvh] overflow-y-auto transition-colors">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">GIS Map Layers</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          {layers.map((layer) => (
            <div
              key={layer.id}
              onClick={() => onToggleLayer(layer.id)}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  {getLayerIcon(layer.id)}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{layer.name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{getLayerCount(layer.id)}</div>
                </div>
              </div>

              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                  layer.visible
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-400 dark:text-slate-600'
                }`}
              >
                {layer.visible && <Check className="w-4 h-4" />}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};
