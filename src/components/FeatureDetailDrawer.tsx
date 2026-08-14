import React from 'react';
import { GisFeature } from '../types/gis';
import { formatDistance, formatArea, formatCoordinates } from '../utils/geoCalculations';
import {
  X,
  MapPin,
  Spline,
  Hexagon,
  Edit2,
  Trash2,
  Calendar,
  User,
  Camera,
  Layers,
  FileCheck,
  CheckCircle2,
  Clock,
  Compass,
} from 'lucide-react';

interface FeatureDetailDrawerProps {
  feature: GisFeature | null;
  onClose: () => void;
  onEdit: (feature: GisFeature) => void;
  onDelete: (id: string) => void;
  onViewPhoto: (photoUrl: string, caption?: string) => void;
}

export const FeatureDetailDrawer: React.FC<FeatureDetailDrawerProps> = ({
  feature,
  onClose,
  onEdit,
  onDelete,
  onViewPhoto,
}) => {
  if (!feature) return null;

  const p = feature.properties;
  const geom = feature.geometry;

  return (
    <div className="absolute bottom-2 left-2 right-2 md:left-4 md:right-auto md:w-96 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/90 rounded-3xl p-4 shadow-2xl select-none animate-in slide-in-from-bottom-5 duration-200 max-h-[60dvh] sm:max-h-[75vh] overflow-y-auto transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {geom.type === 'Point' && (
            <div className="p-2 rounded-xl bg-blue-500/15 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
              <MapPin className="w-4 h-4" />
            </div>
          )}
          {geom.type === 'LineString' && (
            <div className="p-2 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <Spline className="w-4 h-4" />
            </div>
          )}
          {geom.type === 'Polygon' && (
            <div className="p-2 rounded-xl bg-purple-500/15 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 border border-purple-500/30">
              <Hexagon className="w-4 h-4" />
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{p.name || 'Unnamed Feature'}</h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{p.category}</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Geometry Metrics */}
      <div className="mt-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 text-xs font-mono">
        {geom.type === 'Point' && (
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
            <span className="text-slate-500 dark:text-slate-400 font-sans">Location:</span>
            <span className="text-blue-600 dark:text-blue-400 font-bold">
              {formatCoordinates((geom.coordinates as number[])[0], (geom.coordinates as number[])[1])}
            </span>
          </div>
        )}
        {geom.type === 'LineString' && (
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
            <span className="text-slate-500 dark:text-slate-400 font-sans">Total Length:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              {formatDistance(p.calculatedLength || 0)}
            </span>
          </div>
        )}
        {geom.type === 'Polygon' && (
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
            <span className="text-slate-500 dark:text-slate-400 font-sans">Calculated Area:</span>
            <span className="text-purple-600 dark:text-purple-400 font-bold">
              {formatArea(p.calculatedArea || 0).primary}
            </span>
          </div>
        )}
      </div>

      {/* Description */}
      {p.description && (
        <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/30 p-2 rounded-xl border border-slate-200 dark:border-slate-800/40">
          {p.description}
        </p>
      )}

      {/* Surveyor Metadata */}
      <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <User className="w-3 h-3 text-slate-400 dark:text-slate-500" />
          {p.surveyor}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3 text-slate-400 dark:text-slate-500" />
          {p.surveyDate}
        </span>
      </div>

      {/* Photos Thumbnail strip */}
      {feature.photos && feature.photos.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          {feature.photos.map((ph) => (
            <button
              key={ph.id}
              onClick={() => onViewPhoto(ph.url || ph.dataUrl || '', ph.caption)}
              className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0 hover:scale-105 transition-transform"
            >
              <img
                src={ph.url || ph.dataUrl}
                alt={ph.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
          <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Camera className="w-3 h-3 text-blue-600 dark:text-blue-400" /> {feature.photos.length} photo(s)
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <button
          onClick={() => onEdit(feature)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
        >
          <Edit2 className="w-3.5 h-3.5" />
          <span>Edit Attributes</span>
        </button>

        <button
          onClick={() => {
            if (confirm(`Delete "${p.name || 'this feature'}"?`)) {
              onDelete(feature.id);
              onClose();
            }
          }}
          className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors"
          title="Delete feature"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
