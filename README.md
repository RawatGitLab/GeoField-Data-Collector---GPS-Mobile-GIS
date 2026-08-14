# GeoField GIS - Mobile Field Mapping & Spatial Data Collector

A professional, offline-capable GIS field survey and spatial data collection application designed for surveyors, environmental scientists, and GIS analysts.

## Features
- **Spatial Geometry Collection**: Survey Points (markers/infrastructure), Lines (paths/pipelines), and Polygons (parcels/zones).
- **GPS & Telemetry**: Real-time GPS tracking, current location acquisition, heading, speed, altitude, and accuracy indicators.
- **Cartographic Basemaps**: High-resolution Satellite Imagery, OpenStreetMap, Topographic Contours, and Dark/Light Carto basemaps.
- **Spatial Analytics & Offline Sync**: In-browser indexed spatial metrics, area & perimeter calculation (WGS 84 / EPSG:4326), offline queue with automatic sync.
- **GIS Exports**: ESRI Shapefile (.shp, .shx, .dbf, .prj) and standard GeoJSON (.geojson) export packages compatible with QGIS 3.x, ArcGIS Pro, and GDAL.

---

## Deployment on Render

Deploying this app on **Render** (Web Service):

1. **Create New Web Service**:
   - Connect your GitHub repository to [Render](https://render.com).
2. **Configure Service Settings**:
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
3. **Environment Variables**:
   - `NODE_ENV`: `production`
   - *(Optional)* `PORT`: Render sets this automatically.

---

## Local Development

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Production build
npm run build

# Start production server
npm start
```
