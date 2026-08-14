import { Request, Response } from 'express';
import { db } from './db';
import { toGeoJson } from '../src/utils/geojsonExporter';
import { createShapefileZip, createAllLayersShapefileZip } from '../src/utils/shapefileExporter';
import { GeometryType } from '../src/types/gis';

export const getFeatures = (req: Request, res: Response) => {
  try {
    const { type, category, surveyor, minLng, minLat, maxLng, maxLat } = req.query;
    let features = db.getAll();

    if (type && type !== 'All') {
      features = features.filter((f) => f.geometry.type === type);
    }
    if (category) {
      features = features.filter((f) => f.properties.category.toLowerCase().includes(String(category).toLowerCase()));
    }
    if (surveyor) {
      features = features.filter((f) => f.properties.surveyor.toLowerCase().includes(String(surveyor).toLowerCase()));
    }
    if (minLng && minLat && maxLng && maxLat) {
      features = db.findWithinBBox(Number(minLng), Number(minLat), Number(maxLng), Number(maxLat));
    }

    res.json({ success: true, count: features.length, data: features });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getFeatureById = (req: Request, res: Response) => {
  try {
    const feature = db.getById(req.params.id);
    if (!feature) {
      return res.status(404).json({ success: false, error: 'Feature not found' });
    }
    res.json({ success: true, data: feature });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const createFeature = (req: Request, res: Response) => {
  try {
    const { geometry, properties, gps, photos } = req.body;

    // Validate geometry
    if (!geometry || !geometry.type || !geometry.coordinates) {
      return res.status(400).json({ success: false, error: 'Valid GeoJSON geometry is required' });
    }

    if (geometry.type === 'Point' && (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2)) {
      return res.status(400).json({ success: false, error: 'Point requires [longitude, latitude] coordinates' });
    }

    if (geometry.type === 'LineString' && (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2)) {
      return res.status(400).json({ success: false, error: 'LineString requires at least 2 coordinate pairs' });
    }

    if (geometry.type === 'Polygon') {
      const rings = geometry.coordinates;
      if (!Array.isArray(rings) || !Array.isArray(rings[0]) || rings[0].length < 3) {
        return res.status(400).json({ success: false, error: 'Polygon requires at least 3 vertices' });
      }
    }

    const newFeature = db.create(req.body);
    res.status(201).json({ success: true, data: newFeature });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const updateFeature = (req: Request, res: Response) => {
  try {
    const updated = db.update(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Feature not found' });
    }
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const deleteFeature = (req: Request, res: Response) => {
  try {
    const deleted = db.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Feature not found' });
    }
    res.json({ success: true, message: 'Feature deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getNearby = (req: Request, res: Response) => {
  try {
    const { lng, lat, radiusMeters } = req.query;
    if (!lng || !lat) {
      return res.status(400).json({ success: false, error: 'lng and lat query parameters are required' });
    }
    const features = db.findNearby(Number(lng), Number(lat), Number(radiusMeters) || 5000);
    res.json({ success: true, count: features.length, data: features });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const exportGeoJson = (req: Request, res: Response) => {
  try {
    const { type } = req.query;
    const features = db.getAll();
    const geojson = toGeoJson(features, (type as GeometryType) || 'All');

    res.setHeader('Content-Type', 'application/geo+json');
    res.setHeader('Content-Disposition', `attachment; filename="geofield_export_${type || 'all'}.geojson"`);
    res.json(geojson);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const exportShapefile = async (req: Request, res: Response) => {
  try {
    const { type } = req.query;
    const features = db.getAll();

    let zipBlob: Blob;
    let filename = 'survey_export_all_shp.zip';

    if (type && type !== 'All') {
      zipBlob = await createShapefileZip(features, type as GeometryType, `survey_${String(type).toLowerCase()}`);
      filename = `survey_${String(type).toLowerCase()}_shp.zip`;
    } else {
      zipBlob = await createAllLayersShapefileZip(features);
    }

    const buffer = Buffer.from(await zipBlob.arrayBuffer());
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const syncOfflineBatch = (req: Request, res: Response) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'items array is required' });
    }
    const result = db.syncBatch(items);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getStats = (req: Request, res: Response) => {
  try {
    const features = db.getAll();
    let pointCount = 0;
    let lineCount = 0;
    let polygonCount = 0;
    let totalAreaM2 = 0;
    let totalDistanceKm = 0;
    const categories: Record<string, number> = {};

    features.forEach((f) => {
      if (f.geometry.type === 'Point') pointCount++;
      if (f.geometry.type === 'LineString') {
        lineCount++;
        totalDistanceKm += (f.properties.calculatedLength || 0) / 1000;
      }
      if (f.geometry.type === 'Polygon') {
        polygonCount++;
        totalAreaM2 += f.properties.calculatedArea || 0;
      }
      const cat = f.properties.category || 'Uncategorized';
      categories[cat] = (categories[cat] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        totalFeatures: features.length,
        pointCount,
        lineCount,
        polygonCount,
        totalAreaM2,
        totalAreaHectares: totalAreaM2 / 10000,
        totalDistanceKm,
        categories,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};
