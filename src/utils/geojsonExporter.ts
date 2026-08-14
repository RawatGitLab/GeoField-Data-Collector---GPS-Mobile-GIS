import { GisFeature, GeometryType, GeoJsonFeatureCollection } from '../types/gis';

/**
 * Converts internal GisFeature array to standard RFC 7946 GeoJSON FeatureCollection
 */
export function toGeoJson(
  features: GisFeature[],
  geometryFilter?: GeometryType | 'All'
): GeoJsonFeatureCollection {
  const filtered =
    !geometryFilter || geometryFilter === 'All'
      ? features
      : features.filter((f) => f.geometry.type === geometryFilter);

  return {
    type: 'FeatureCollection',
    name: 'GeoField_Collector_Survey_Export',
    crs: {
      type: 'name',
      properties: {
        name: 'urn:ogc:def:crs:OGC:1.3:CRS84',
      },
    },
    features: filtered.map((f) => {
      // Flatten properties for QGIS/ArcGIS import
      const props: Record<string, any> = {
        id: f.id,
        name: f.properties.name,
        category: f.properties.category,
        surveyor: f.properties.surveyor,
        surveyDate: f.properties.surveyDate,
        status: f.properties.status || 'Active',
        condition: f.properties.condition || 'Good',
        description: f.properties.description || f.properties.remarks || '',
        createdAt: f.createdAt,
        updatedAt: f.updatedAt,
      };

      if (f.properties.material) props.material = f.properties.material;
      if (f.properties.landType) props.landType = f.properties.landType;
      if (f.properties.ownership) props.ownership = f.properties.ownership;
      if (f.properties.calculatedLength) props.length_m = f.properties.calculatedLength;
      if (f.properties.calculatedArea) props.area_m2 = f.properties.calculatedArea;
      if (f.properties.calculatedPerimeter) props.perimeter_m = f.properties.calculatedPerimeter;

      if (f.gps) {
        if (f.gps.accuracy) props.gps_accuracy_m = f.gps.accuracy;
        if (f.gps.altitude) props.gps_altitude_m = f.gps.altitude;
        if (f.gps.heading) props.gps_heading_deg = f.gps.heading;
        if (f.gps.speed) props.gps_speed_kmh = f.gps.speed;
      }

      if (f.photos && f.photos.length > 0) {
        props.photo_count = f.photos.length;
        props.photo_urls = f.photos.map((p) => p.url).join('; ');
      }

      // Merge custom fields
      if (f.properties.customFields) {
        Object.entries(f.properties.customFields).forEach(([key, val]) => {
          props[`cf_${key}`] = val;
        });
      }

      return {
        type: 'Feature',
        id: f.id,
        geometry: f.geometry,
        properties: props,
      };
    }),
  };
}

/**
 * Downloads a text/JSON file in browser
 */
export function downloadFile(content: string | Blob, filename: string, mimeType: string = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
