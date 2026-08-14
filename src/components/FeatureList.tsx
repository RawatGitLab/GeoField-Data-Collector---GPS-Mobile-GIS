import React, { useState } from 'react';
import {
  GisFeature,
  GeometryType,
} from '../types/gis';
import { formatDistance, formatArea, formatCoordinates } from '../utils/geoCalculations';
import {
  Search,
  Filter,
  MapPin,
  Spline,
  Hexagon,
  Eye,
  Edit2,
  Trash2,
  Calendar,
  User,
  Camera,
  CheckCircle2,
  Clock,
  ArrowUpDown,
  FileDown,
  Layers,
} from 'lucide-react';

interface FeatureListProps {
  features: GisFeature[];
  filteredFeatures: GisFeature[];
  geometryFilter: GeometryType | 'All';
  setGeometryFilter: (filter: GeometryType | 'All') => void;
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onSelectAndZoom: (feature: GisFeature) => void;
  onEditFeature: (feature: GisFeature) => void;
  onDeleteFeature: (id: string) => void;
  onViewPhoto: (photoUrl: string, caption?: string) => void;
}

export const FeatureList: React.FC<FeatureListProps> = ({
  features,
  filteredFeatures,
  geometryFilter,
  setGeometryFilter,
  categoryFilter,
  setCategoryFilter,
  searchQuery,
  setSearchQuery,
  onSelectAndZoom,
  onEditFeature,
  onDeleteFeature,
  onViewPhoto,
}) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Extract unique categories for filter
  const uniqueCategories = Array.from(
    new Set(features.map((f) => f.properties.category).filter(Boolean))
  );

  const pointCount = features.filter((f) => f.geometry.type === 'Point').length;
  const lineCount = features.filter((f) => f.geometry.type === 'LineString').length;
  const polygonCount = features.filter((f) => f.geometry.type === 'Polygon').length;

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden select-none transition-colors">
      {/* Top Search & Filter Bar */}
      <div className="p-4 bg-white dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">Collected GIS Features</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filteredFeatures.length} of {features.length} records matching criteria
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, description, surveyor, category..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-slate-600"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 text-xs"
            >
              Clear
            </button>
          )}
        </div>

        {/* Geometry Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          <button
            onClick={() => setGeometryFilter('All')}
            className={`px-3 py-1 rounded-xl whitespace-nowrap font-medium transition-colors ${
              geometryFilter === 'All'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            All ({features.length})
          </button>

          <button
            onClick={() => setGeometryFilter('Point')}
            className={`flex items-center gap-1 px-3 py-1 rounded-xl whitespace-nowrap font-medium transition-colors ${
              geometryFilter === 'Point'
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Points ({pointCount})</span>
          </button>

          <button
            onClick={() => setGeometryFilter('LineString')}
            className={`flex items-center gap-1 px-3 py-1 rounded-xl whitespace-nowrap font-medium transition-colors ${
              geometryFilter === 'LineString'
                ? 'bg-emerald-600 text-white font-bold shadow-sm'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Spline className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Lines ({lineCount})</span>
          </button>

          <button
            onClick={() => setGeometryFilter('Polygon')}
            className={`flex items-center gap-1 px-3 py-1 rounded-xl whitespace-nowrap font-medium transition-colors ${
              geometryFilter === 'Polygon'
                ? 'bg-purple-600 text-white font-bold shadow-sm'
                : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Hexagon className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Polygons ({polygonCount})</span>
          </button>
        </div>
      </div>

      {/* Feature Cards List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredFeatures.length === 0 ? (
          <div className="py-16 text-center text-slate-400 dark:text-slate-500 space-y-2">
            <Layers className="w-12 h-12 mx-auto text-slate-400 dark:text-slate-600 opacity-60" />
            <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">No spatial features found</div>
            <p className="text-xs max-w-xs mx-auto">
              No records match your search or filter. Tap the center Collect button to survey new features.
            </p>
          </div>
        ) : (
          filteredFeatures.map((feat) => {
            const p = feat.properties;
            const geom = feat.geometry;
            const isDeleting = deleteConfirmId === feat.id;

            return (
              <div
                key={feat.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-3 shadow-sm dark:shadow-md"
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      {geom.type === 'Point' && (
                        <span className="p-1 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400">
                          <MapPin className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {geom.type === 'LineString' && (
                        <span className="p-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                          <Spline className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {geom.type === 'Polygon' && (
                        <span className="p-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400">
                          <Hexagon className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">{p.name || 'Unnamed Feature'}</h3>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                        {p.category}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        {p.surveyor}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                        {p.surveyDate}
                      </span>
                    </div>
                  </div>

                  {/* Sync Status Badge */}
                  <div>
                    {feat.syncStatus === 'synced' ? (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Synced</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-medium">
                        <Clock className="w-3 h-3" />
                        <span>Queued</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Quantitative Metric Callout */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 text-xs font-mono flex items-center justify-between text-slate-700 dark:text-slate-300">
                  {geom.type === 'Point' && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-slate-500 dark:text-slate-400 font-sans">Coordinates:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold font-mono">
                        {formatCoordinates((geom.coordinates as number[])[0], (geom.coordinates as number[])[1])}
                      </span>
                    </div>
                  )}
                  {geom.type === 'LineString' && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-slate-500 dark:text-slate-400 font-sans">Length:</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold font-mono">
                        {formatDistance(p.calculatedLength || 0)}
                      </span>
                      {p.material && (
                        <span className="text-slate-500 dark:text-slate-400 text-[11px] font-sans">({p.material})</span>
                      )}
                    </div>
                  )}
                  {geom.type === 'Polygon' && (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-slate-500 dark:text-slate-400 font-sans">Area:</span>
                      <span className="text-purple-600 dark:text-purple-400 font-bold font-mono">
                        {formatArea(p.calculatedArea || 0).primary}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 text-[11px] font-sans">
                        Perim: {formatDistance(p.calculatedPerimeter || 0)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Description if present */}
                {p.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {p.description}
                  </p>
                )}

                {/* Photos Row if attached */}
                {feat.photos && feat.photos.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    {feat.photos.map((photo) => (
                      <button
                        key={photo.id}
                        onClick={() => onViewPhoto(photo.url || photo.dataUrl || '', photo.caption)}
                        className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 shrink-0 hover:scale-105 transition-transform"
                      >
                        <img
                          src={photo.url || photo.dataUrl}
                          alt={photo.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                      <Camera className="w-3 h-3" /> {feat.photos.length} photo(s)
                    </span>
                  </div>
                )}

                {/* Card Action Buttons */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <button
                    onClick={() => onSelectAndZoom(feat)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 border border-blue-500/30 text-blue-700 dark:text-blue-300 font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View on Map</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onEditFeature(feat)}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                      title="Edit attributes"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {isDeleting ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onDeleteFeature(feat.id)}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirmId(feat.id)}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-rose-500/15 dark:bg-slate-800 dark:hover:bg-rose-500/20 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                        title="Delete feature"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
