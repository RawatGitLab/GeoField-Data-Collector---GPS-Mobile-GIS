import React, { useState } from 'react';
import { GisFeature, GeometryType } from '../types/gis';
import {
  createShapefileZip,
  createAllLayersShapefileZip,
} from '../utils/shapefileExporter';
import { toGeoJson, downloadFile } from '../utils/geojsonExporter';
import {
  Download,
  FileCode,
  Package,
  Layers,
  MapPin,
  Spline,
  Hexagon,
  Check,
  X,
  FileCheck,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  features: GisFeature[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  features,
}) => {
  const [exportFormat, setExportFormat] = useState<'shapefile' | 'geojson'>('shapefile');
  const [layerScope, setLayerScope] = useState<GeometryType | 'All'>('All');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const pointCount = features.filter((f) => f.geometry.type === 'Point').length;
  const lineCount = features.filter((f) => f.geometry.type === 'LineString').length;
  const polyCount = features.filter((f) => f.geometry.type === 'Polygon').length;

  const handleDownload = async () => {
    try {
      setIsExporting(true);
      setExportSuccess(null);

      if (exportFormat === 'geojson') {
        const geojson = toGeoJson(features, layerScope);
        const filename = `geofield_${layerScope.toLowerCase()}_survey_${new Date().toISOString().split('T')[0]}.geojson`;
        downloadFile(JSON.stringify(geojson, null, 2), filename, 'application/geo+json');
        setExportSuccess(`GeoJSON package (${filename}) downloaded successfully!`);
      } else {
        // Shapefile Export
        let zipBlob: Blob;
        let filename: string;

        if (layerScope === 'All') {
          zipBlob = await createAllLayersShapefileZip(features);
          filename = `geofield_qgis_all_layers_${new Date().toISOString().split('T')[0]}.zip`;
        } else {
          zipBlob = await createShapefileZip(
            features,
            layerScope as GeometryType,
            `geofield_${layerScope.toLowerCase()}`
          );
          filename = `geofield_${layerScope.toLowerCase()}_shp.zip`;
        }

        downloadFile(zipBlob, filename, 'application/zip');
        setExportSuccess(`QGIS ESRI Shapefile package (${filename}) downloaded successfully!`);
      }
    } catch (err: any) {
      console.error('Export error', err);
    } finally {
      setIsExporting(false);
      setTimeout(() => setExportSuccess(null), 5000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm select-none animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto transition-colors">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Export Spatial Datasets</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Download GIS data compatible with QGIS, ArcGIS, and GDAL</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">1. Select Target Format</label>
          <div className="grid grid-cols-2 gap-3">
            {/* Shapefile */}
            <button
              onClick={() => setExportFormat('shapefile')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                exportFormat === 'shapefile'
                  ? 'bg-blue-600/10 dark:bg-blue-600/20 border-blue-500 text-slate-900 dark:text-white shadow-md'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <Package className={`w-5 h-5 ${exportFormat === 'shapefile' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                {exportFormat === 'shapefile' && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-white mt-2">ESRI Shapefile (.zip)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                Includes .shp, .shx, .dbf, .prj (WGS84) ready for direct QGIS drag-and-drop
              </div>
            </button>

            {/* GeoJSON */}
            <button
              onClick={() => setExportFormat('geojson')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                exportFormat === 'geojson'
                  ? 'bg-blue-600/10 dark:bg-blue-600/20 border-blue-500 text-slate-900 dark:text-white shadow-md'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <FileCode className={`w-5 h-5 ${exportFormat === 'geojson' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} />
                {exportFormat === 'geojson' && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
              </div>
              <div className="font-bold text-sm text-slate-900 dark:text-white mt-2">Standard GeoJSON (.geojson)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                RFC 7946 FeatureCollection format for Web GIS, Leaflet, and Mapbox
              </div>
            </button>
          </div>
        </div>

        {/* Layer Scope Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">2. Select Geometry Scope</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => setLayerScope('All')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                layerScope === 'All'
                  ? 'bg-blue-600 text-white font-bold border-blue-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs">All Layers</div>
              <div className="text-[10px] opacity-80">{features.length} features</div>
            </button>

            <button
              onClick={() => setLayerScope('Point')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                layerScope === 'Point'
                  ? 'bg-blue-600 text-white font-bold border-blue-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs">Points Only</div>
              <div className="text-[10px] opacity-80">{pointCount} points</div>
            </button>

            <button
              onClick={() => setLayerScope('LineString')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                layerScope === 'LineString'
                  ? 'bg-emerald-600 text-white font-bold border-emerald-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs">Lines Only</div>
              <div className="text-[10px] opacity-80">{lineCount} lines</div>
            </button>

            <button
              onClick={() => setLayerScope('Polygon')}
              className={`p-2.5 rounded-xl border text-center transition-all ${
                layerScope === 'Polygon'
                  ? 'bg-purple-600 text-white font-bold border-purple-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs">Polygons Only</div>
              <div className="text-[10px] opacity-80">{polyCount} polygons</div>
            </button>
          </div>
        </div>

        {/* QGIS Compatibility Box */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>QGIS 3.x Compatibility Checklist</span>
          </div>
          <ul className="space-y-1 text-slate-600 dark:text-slate-400 text-[11px] list-disc list-inside">
            <li>Coordinate Reference System: <strong className="text-slate-800 dark:text-slate-200">EPSG:4326 (WGS 84)</strong></li>
            <li>Attribute table schema encoded in standard <strong className="text-slate-800 dark:text-slate-200">dBASE III (.dbf)</strong> format.</li>
            <li>Contains valid <strong className="text-slate-800 dark:text-slate-200">.prj</strong> projection metadata and <strong className="text-slate-800 dark:text-slate-200">.cpg</strong> (UTF-8).</li>
            <li>Polygon exterior rings mathematically normalized with closed clockwise order.</li>
          </ul>
        </div>

        {/* Success notification */}
        {exportSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{exportSuccess}</span>
          </div>
        )}

        {/* Download Action Button */}
        <button
          onClick={handleDownload}
          disabled={isExporting || features.length === 0}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-98 text-white font-bold text-sm shadow-xl shadow-blue-600/30 flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
        >
          <Download className="w-5 h-5" />
          <span>
            {isExporting
              ? 'Compiling GIS Package...'
              : `Download ${exportFormat === 'shapefile' ? 'ESRI Shapefile (.zip)' : 'GeoJSON File'}`}
          </span>
        </button>
      </div>
    </div>
  );
};
