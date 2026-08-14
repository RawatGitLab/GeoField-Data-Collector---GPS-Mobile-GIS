import React, { useState, useRef } from 'react';
import {
  GisFeature,
  GisGeometry,
  GeometryType,
  PhotoAttachment,
  CustomField,
  GpsTelemetry,
} from '../types/gis';
import {
  calculateLineLength,
  calculatePolygonArea,
  calculatePolygonPerimeter,
  formatDistance,
  formatArea,
} from '../utils/geoCalculations';
import {
  Camera,
  Upload,
  Trash2,
  Plus,
  Check,
  X,
  MapPin,
  Spline,
  Hexagon,
  Calendar,
  User,
  Tag,
  FileText,
  Layers,
  AlertCircle,
} from 'lucide-react';

interface FeatureFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (feature: GisFeature) => Promise<void>;
  initialGeometry: GisGeometry;
  gpsTelemetry: GpsTelemetry;
  existingFeature?: GisFeature | null;
  surveyorName: string;
}

const POINT_CATEGORIES = [
  'Water Source',
  'Survey Marker',
  'Infrastructure',
  'Forestry',
  'Environmental',
  'Heritage / Cultural',
  'Landmark',
  'Hazard / Risk',
  'Other Point Asset',
];

const LINE_CATEGORIES = [
  'Trail / Path',
  'Paved Road',
  'Unpaved Road',
  'Water Pipeline',
  'River / Stream',
  'Power Line',
  'Fence / Boundary Wall',
  'Drainage Channel',
];

const POLYGON_CATEGORIES = [
  'Forestry / Conservation',
  'Agricultural Land',
  'Water Body / Wetland',
  'Commercial Area',
  'Residential Settlement',
  'Protected Catchment',
  'Recreational Park',
  'Mining / Quarry Zone',
];

export const FeatureFormModal: React.FC<FeatureFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialGeometry,
  gpsTelemetry,
  existingFeature,
  surveyorName,
}) => {
  if (!isOpen) return null;

  const geomType = initialGeometry.type;

  // Compute geometric measurements
  const calculatedLength =
    geomType === 'LineString'
      ? calculateLineLength(initialGeometry.coordinates as number[][])
      : undefined;

  const calculatedArea =
    geomType === 'Polygon'
      ? calculatePolygonArea((initialGeometry.coordinates as number[][][])[0] || [])
      : undefined;

  const calculatedPerimeter =
    geomType === 'Polygon'
      ? calculatePolygonPerimeter((initialGeometry.coordinates as number[][][])[0] || [])
      : undefined;

  // Form State
  const [name, setName] = useState<string>(existingFeature?.properties.name || '');
  const [category, setCategory] = useState<string>(
    existingFeature?.properties.category ||
      (geomType === 'Point'
        ? POINT_CATEGORIES[0]
        : geomType === 'LineString'
        ? LINE_CATEGORIES[0]
        : POLYGON_CATEGORIES[0])
  );
  const [surveyor, setSurveyor] = useState<string>(
    existingFeature?.properties.surveyor || surveyorName
  );
  const [surveyDate, setSurveyDate] = useState<string>(
    existingFeature?.properties.surveyDate || new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<string>(existingFeature?.properties.status || 'Active');
  const [condition, setCondition] = useState<string>(existingFeature?.properties.condition || 'Good');
  const [description, setDescription] = useState<string>(
    existingFeature?.properties.description || ''
  );
  const [remarks, setRemarks] = useState<string>(existingFeature?.properties.remarks || '');

  // Line specific
  const [material, setMaterial] = useState<string>(
    existingFeature?.properties.material || (geomType === 'LineString' ? 'Earthen' : '')
  );

  // Polygon specific
  const [landType, setLandType] = useState<string>(
    existingFeature?.properties.landType || (geomType === 'Polygon' ? 'Community Land' : '')
  );
  const [ownership, setOwnership] = useState<string>(
    existingFeature?.properties.ownership || (geomType === 'Polygon' ? 'Public / State' : '')
  );

  // Photos
  const [photos, setPhotos] = useState<PhotoAttachment[]>(existingFeature?.photos || []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Custom Fields
  const [customFields, setCustomFields] = useState<Array<{ key: string; value: string }>>(() => {
    if (existingFeature?.properties.customFields) {
      return Object.entries(existingFeature.properties.customFields).map(([key, val]) => ({
        key,
        value: String(val),
      }));
    }
    return [];
  });
  const [newFieldKey, setNewFieldKey] = useState<string>('');
  const [newFieldValue, setNewFieldValue] = useState<string>('');
  const [showAddCustom, setShowAddCustom] = useState<boolean>(false);

  const [saving, setSaving] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Handle Photo Upload / Capture
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        const newPhoto: PhotoAttachment = {
          id: `photo_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          url: dataUrl,
          dataUrl,
          name: file.name,
          timestamp: Date.now(),
          latitude: gpsTelemetry.latitude,
          longitude: gpsTelemetry.longitude,
          caption: `Captured at ${new Date().toLocaleTimeString()}`,
        };
        setPhotos((prev) => [...prev, newPhoto]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleAddCustomField = () => {
    if (!newFieldKey.trim()) return;
    setCustomFields((prev) => [
      ...prev,
      { key: newFieldKey.trim().toLowerCase().replace(/\s+/g, '_'), value: newFieldValue },
    ]);
    setNewFieldKey('');
    setNewFieldValue('');
    setShowAddCustom(false);
  };

  const handleRemoveCustomField = (index: number) => {
    setCustomFields((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setValidationError('Please enter a valid feature name.');
      return;
    }

    setSaving(true);
    setValidationError(null);

    try {
      // Build custom fields object
      const customObj: Record<string, string | number | boolean> = {};
      customFields.forEach((f) => {
        if (f.key.trim()) {
          customObj[f.key] = f.value;
        }
      });

      const featureToSave: GisFeature = {
        id: existingFeature?.id || `feat_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        type: 'Feature',
        geometry: initialGeometry,
        properties: {
          id: existingFeature?.id || '',
          name: name.trim(),
          category,
          surveyor: surveyor.trim() || surveyorName,
          surveyDate,
          status,
          condition,
          description: description.trim(),
          remarks: remarks.trim(),
          material: geomType === 'LineString' ? material : undefined,
          landType: geomType === 'Polygon' ? landType : undefined,
          ownership: geomType === 'Polygon' ? ownership : undefined,
          calculatedLength,
          calculatedArea,
          calculatedPerimeter,
          customFields: Object.keys(customObj).length > 0 ? customObj : undefined,
        },
        gps: {
          accuracy: gpsTelemetry.accuracy,
          altitude: gpsTelemetry.altitude,
          heading: gpsTelemetry.heading,
          speed: gpsTelemetry.speed,
          capturedAt: new Date().toISOString(),
        },
        photos,
        syncStatus: existingFeature?.syncStatus || 'pending_create',
        createdAt: existingFeature?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSave(featureToSave);
      onClose();
    } catch (err: any) {
      setValidationError(err.message || 'Failed to save feature');
    } finally {
      setSaving(false);
    }
  };

  const getGeometryBadge = () => {
    if (geomType === 'Point') {
      return (
        <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
          <MapPin className="w-3.5 h-3.5" /> Point Feature
        </span>
      );
    }
    if (geomType === 'LineString') {
      return (
        <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
          <Spline className="w-3.5 h-3.5" /> Line Feature ({formatDistance(calculatedLength || 0)})
        </span>
      );
    }
    const areaFmt = formatArea(calculatedArea || 0);
    return (
      <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold border border-purple-500/30">
        <Hexagon className="w-3.5 h-3.5" /> Polygon ({areaFmt.primary})
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/70 backdrop-blur-sm select-none animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden transition-colors">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {existingFeature ? 'Edit GIS Feature' : 'Save New Spatial Feature'}
              </h2>
              {getGeometryBadge()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Capture attributes and geotagged photographic evidence</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Feature Name */}
          <div className="space-y-1">
            <label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
              <span>Feature Name *</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Naula Kholsir Spring #2"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-sm placeholder:text-slate-400 dark:placeholder:text-slate-600"
            />
          </div>

          {/* Category & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-700 dark:text-slate-300 font-semibold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
              >
                {(geomType === 'Point'
                  ? POINT_CATEGORIES
                  : geomType === 'LineString'
                  ? LINE_CATEGORIES
                  : POLYGON_CATEGORIES
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-700 dark:text-slate-300 font-semibold">Condition / Health</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
              >
                <option value="Excellent">Excellent / Pristine</option>
                <option value="Good">Good / Operational</option>
                <option value="Fair">Fair / Moderate</option>
                <option value="Needs Maintenance">Needs Maintenance</option>
                <option value="Damaged / Critical">Damaged / Critical</option>
              </select>
            </div>
          </div>

          {/* Geometry Specific Fields */}
          {geomType === 'LineString' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <label className="text-slate-700 dark:text-slate-300 font-semibold">Line Material / Type</label>
                <input
                  type="text"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="e.g. HDPE Pipe, Crushed Gravel, Asphalt"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-700 dark:text-slate-300 font-semibold">Calculated Distance</label>
                <div className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                  {formatDistance(calculatedLength || 0)}
                </div>
              </div>
            </div>
          )}

          {geomType === 'Polygon' && (
            <div className="space-y-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-700 dark:text-slate-300 font-semibold">Land Type / Classification</label>
                  <input
                    type="text"
                    value={landType}
                    onChange={(e) => setLandType(e.target.value)}
                    placeholder="e.g. Pine Forest, Wetland, Farmland"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-slate-700 dark:text-slate-300 font-semibold">Ownership / Tenure</label>
                  <input
                    type="text"
                    value={ownership}
                    onChange={(e) => setOwnership(e.target.value)}
                    placeholder="e.g. Panchayat Forest, Private, Govt"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Calculated Area</div>
                  <div className="text-purple-600 dark:text-purple-400 font-mono font-bold">
                    {formatArea(calculatedArea || 0).primary}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase">Perimeter</div>
                  <div className="text-slate-800 dark:text-slate-200 font-mono font-bold">
                    {formatDistance(calculatedPerimeter || 0)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Surveyor and Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>Surveyor Name</span>
              </label>
              <input
                type="text"
                value={surveyor}
                onChange={(e) => setSurveyor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Survey Date</span>
              </label>
              <input
                type="date"
                value={surveyDate}
                onChange={(e) => setSurveyDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs"
              />
            </div>
          </div>

          {/* Description & Remarks */}
          <div className="space-y-1">
            <label className="text-slate-700 dark:text-slate-300 font-semibold">Description / Field Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide detailed spatial and qualitative observations..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white text-xs resize-none"
            />
          </div>

          {/* Geotagged Photos Section */}
          <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Geotagged Photo Evidence ({photos.length})</span>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 border border-blue-500/30 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Photo</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={handlePhotoSelect}
            />

            {/* Photo thumbnails grid */}
            {photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group rounded-xl overflow-hidden aspect-video border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950"
                  >
                    <img
                      src={photo.url || photo.dataUrl}
                      alt={photo.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      className="absolute top-1 right-1 p-1 rounded-lg bg-rose-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 bg-slate-50 dark:bg-slate-950/40 flex flex-col items-center justify-center text-slate-500 hover:text-slate-700 dark:hover:text-slate-400 transition-colors"
              >
                <Camera className="w-5 h-5 mb-1" />
                <span className="text-[11px]">Click or tap to snap / upload photo evidence</span>
              </div>
            )}
          </div>

          {/* Custom Fields Section */}
          <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Tag className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Custom Attributes ({customFields.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCustom((prev) => !prev)}
                className="text-xs text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium"
              >
                {showAddCustom ? 'Cancel' : '+ Add Custom Field'}
              </button>
            </div>

            {showAddCustom && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newFieldKey}
                    onChange={(e) => setNewFieldKey(e.target.value)}
                    placeholder="Field Name (e.g. soil_ph)"
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                  <input
                    type="text"
                    value={newFieldValue}
                    onChange={(e) => setNewFieldValue(e.target.value)}
                    placeholder="Value (e.g. 6.8)"
                    className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomField}
                  className="w-full py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-500"
                >
                  Confirm Attribute
                </button>
              </div>
            )}

            {customFields.length > 0 && (
              <div className="space-y-1.5">
                {customFields.map((cf, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-100 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <span className="font-mono text-slate-500 dark:text-slate-400">{cf.key}:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{cf.value}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomField(idx)}
                      className="text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 ml-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white font-bold text-xs shadow-lg shadow-blue-600/30 flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{saving ? 'Saving...' : existingFeature ? 'Update Feature' : 'Save to GIS Database'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
