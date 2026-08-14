<div align="center">

# 📍 GeoField GIS
### Mobile Field Mapping & Spatial Data Collector

**A professional, offline-capable GIS field survey application for surveyors, environmental scientists, and GIS analysts.**

🌐 **Live Demo:** [geo-field-data-collector-gps-mobile.vercel.app](https://geo-field-data-collector-gps-mobile.vercel.app)

![Status](https://img.shields.io/badge/status-active--development-brightgreen)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-GIS%20Mapping-199900?logo=leaflet&logoColor=white)
![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

</div>

---

## 🧭 Overview

**GeoField GIS** turns any smartphone into a lightweight **mobile GIS field-survey tool**. Field surveyors can capture 📍 Points, 〰️ Lines, and ⬡ Polygons directly from GPS, attach attributes and photos 📸, and export professional, QGIS-ready spatial datasets — even when the signal drops in the field. 🏔️

Built for real fieldwork across terrain like Uttarakhand's Himalayan districts — springs, water sources, footpaths, forest boundaries, and land parcels — where connectivity is never guaranteed and coordinate accuracy always matters.

---

## ✨ Features

### ✅ Currently Implemented

| Category | Capability |
|---|---|
| 🗺️ **Geometry Collection** | Survey **Points** (markers/infrastructure), **Lines** (paths/pipelines), and **Polygons** (parcels/zones) |
| 📡 **GPS & Telemetry** | Real-time GPS tracking, current location acquisition, heading, speed, altitude, and live accuracy indicators |
| 🛰️ **Cartographic Basemaps** | High-resolution Satellite Imagery, OpenStreetMap, Topographic Contours, and Dark/Light Carto basemaps |
| 📊 **Spatial Analytics & Offline Sync** | In-browser indexed spatial metrics, area & perimeter calculation (WGS 84 / EPSG:4326), offline queue with automatic sync |
| 📦 **GIS Exports** | ESRI Shapefile (`.shp`, `.shx`, `.dbf`, `.prj`) and standard GeoJSON (`.geojson`) packages compatible with QGIS 3.x, ArcGIS Pro, and GDAL |

### 🚧 Planned / Roadmap

> The items below reflect the fuller product vision for GeoField GIS and are earmarked for upcoming development phases.

- 📝 Dynamic per-geometry attribute forms (custom fields: text, number, dropdown, date, boolean)
- 📷 In-app photo capture & attachment per feature, with external storage + URL reference in MongoDB
- 🔐 JWT authentication with **Admin / Surveyor / Viewer** roles
- 📶 Full offline-first mode via **IndexedDB** with conflict-safe background sync
- 🧮 Feature management screen — search, filter, edit geometry/attributes, zoom-to-feature
- 📤 Geometry-specific Shapefile exports (`points.zip`, `lines.zip`, `polygons.zip`) bundled in one download
- 📈 GIS dashboard — total features, area/distance surveyed, recent survey activity
- 🌍 Extensible CRS support beyond WGS 84 (UTM, regional EPSG codes)
- 🧵 GPS track recording mode (continuous logging while walking a line/polygon boundary)

---

## 🛠️ Tech Stack

**Frontend** 🎨
- ⚛️ React + TypeScript
- ⚡ Vite
- 🍃 Leaflet & React-Leaflet
- 💨 Tailwind CSS
- 🎯 Lucide React icons

**Backend** 🔧
- 🟢 Node.js + Express (TypeScript)
- 🍃 MongoDB + Mongoose (`2dsphere` spatial indexing)
- 🌐 REST API architecture

**Geospatial** 🌍
- 🗂️ GeoJSON as the canonical interchange format
- 📐 ESRI Shapefile export (`.shp` / `.shx` / `.dbf` / `.prj`)
- 🧭 WGS 84 (EPSG:4326) as the default CRS

---

## 📁 Project Structure

```text
GeoField-Data-Collector---GPS-Mobile-GIS/
│
├── 📂 src/                 # React + TypeScript frontend
│   ├── components/         # Map, controls, forms, UI elements
│   ├── pages/               # App views/screens
│   └── ...
│
├── 📂 server/               # Express backend & API logic
│
├── 📄 server.ts             # Server entry point
├── 📄 index.html            # App shell
├── 📄 package.json
├── 📄 tsconfig.json
├── 📄 vite.config.ts
├── 📄 metadata.json
└── 📄 .gitignore
```

---

## 🗺️ How It Works

```text
📱 Open App
     ↓
🛰️  GPS Acquired
     ↓
➕ Add Feature (Point / Line / Polygon)
     ↓
📍 Capture Coordinates
     ↓
💾 Save to MongoDB (GeoJSON format)
     ↓
📤 Export → GeoJSON / Shapefile
     ↓
🖥️  Open directly in QGIS
```

Every geometry is stored using a **GeoJSON-compatible schema** with a `2dsphere` index, so spatial queries (near, within, intersects, bounding box) stay fast even as the dataset grows. 🚀

```javascript
{
  geometry: {
    type: "Point",
    coordinates: [longitude, latitude] // ⚠️ GeoJSON order — lng first!
  },
  properties: {
    name: String,
    category: String,
    description: String
  },
  gps: {
    accuracy: Number,
    altitude: Number,
    heading: Number,
    speed: Number
  },
  createdBy: String,
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🚀 Getting Started

### 📋 Prerequisites
- 🟢 Node.js (LTS recommended)
- 🍃 MongoDB instance (local or Atlas)

### 💻 Local Development

```bash
# 📦 Install dependencies
npm install

# 🔥 Start local development server
npm run dev

# 🏗️ Production build
npm run build

# ▶️ Start production server
npm start
```

The app runs as a **mobile-first** experience — for the best GPS accuracy and camera access, open it on a smartphone browser over HTTPS. 📱

---

## ☁️ Deployment (Render)

This app is configured to deploy as a **Web Service** on [Render](https://render.com):

1. 🔗 **Connect Repository** — link this GitHub repo to Vercel
2. ⚙️ **Configure Service**
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. 🔐 **Environment Variables**
   - `NODE_ENV=production`
   - `PORT` *(Vercel sets this automatically)*
   - MongoDB connection string (Atlas URI)

> 💡 Currently live via Vercel: [geo-field-data-collector-gps-mobile.vercel.app](https://geo-field-data-collector-gps-mobile.vercel.app)

---

## 🌍 GeoJSON & Shapefile Compatibility

Exports are built to open cleanly in the tools GIS professionals already use:

| Tool | Status |
|---|---|
| 🟩 QGIS 3.x | ✅ Verified target |
| 🟦 ArcGIS Pro | ✅ Compatible |
| 🛰️ GDAL / OGR pipelines | ✅ Compatible |
| 🌐 GeoServer | ✅ Compatible |

Coordinate order and CRS are never assumed — everything defaults to **`[longitude, latitude]`** in **WGS 84 (EPSG:4326)**, with a valid `.prj` shipped alongside every Shapefile export. 📐

---

## ⚠️ Field-Use Considerations

- 📶 GPS accuracy is surfaced live — poor accuracy (large radius) is flagged so surveyors can reposition before saving a feature
- 🔋 Designed to minimize battery/data drain during long field sessions
- 🧭 Built for real terrain: hillside trails, springs, water sources, and land parcels across Himalayan field conditions

---

## 🤝 Contributing

Contributions, issue reports, and feature suggestions are welcome! 🙌

1. 🍴 Fork the repository
2. 🌿 Create a feature branch (`git checkout -b feature/amazing-feature`)
3. 💬 Commit your changes
4. 📬 Open a Pull Request

---

## 📜 License

Distributed under the **MIT License**. See `LICENSE` for details.

---

<div align="center">

### 🏔️ Built for field GIS work in Uttarakhand & beyond

**GitHub:** [@RawatGitLab](https://github.com/RawatGitLab) &nbsp;•&nbsp; 🌐 [Live App](https://geo-field-data-collector-gps-mobile.vercel.app)

📍 Points • 〰️ Lines • ⬡ Polygons — **GPS → MongoDB → GeoJSON → Shapefile → QGIS**

</div>
