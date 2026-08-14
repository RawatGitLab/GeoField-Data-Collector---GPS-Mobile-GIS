import JSZip from 'jszip';
import { GisFeature, GeometryType } from '../types/gis';
import { computeBoundingBox, ensureClosedRing, ensureClockwise } from './geoCalculations';

/**
 * High-Precision ESRI Shapefile Generator (SHP, SHX, DBF, PRJ, CPG)
 * 100% compliant with ESRI Shapefile Technical Description & QGIS 3.x
 */

const WGS84_PRJ = `GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]`;
const CODE_PAGE_CPG = 'UTF-8';

interface DbfField {
  name: string;
  type: 'C' | 'N' | 'D';
  size: number;
  decimals: number;
}

/**
 * Builds binary SHP and SHX files for Point (type 1), PolyLine (type 3), or Polygon (type 5)
 */
function createShpAndShx(features: GisFeature[], geometryType: GeometryType) {
  let shapeTypeNum = 1;
  if (geometryType === 'LineString') shapeTypeNum = 3;
  if (geometryType === 'Polygon') shapeTypeNum = 5;

  // Compute total bounding box
  const allCoords: number[][] = [];
  features.forEach((f) => {
    if (f.geometry.type === 'Point') {
      const c = f.geometry.coordinates as number[];
      allCoords.push([c[0], c[1]]);
    } else if (f.geometry.type === 'LineString') {
      const coords = f.geometry.coordinates as number[][];
      coords.forEach((c) => allCoords.push([c[0], c[1]]));
    } else if (f.geometry.type === 'Polygon') {
      const rings = f.geometry.coordinates as number[][][];
      if (rings && rings[0]) {
        rings[0].forEach((c) => allCoords.push([c[0], c[1]]));
      }
    }
  });

  const [minX, minY, maxX, maxY] = allCoords.length > 0
    ? computeBoundingBox(allCoords)
    : [0, 0, 0, 0];

  // Calculate buffer sizes needed
  let shpContentLengthBytes = 0;
  const recordHeadersAndData: Array<{
    recordNumber: number;
    contentLengthWords: number;
    shapeBuffer: Uint8Array;
  }> = [];

  features.forEach((f, idx) => {
    const recordNum = idx + 1;

    if (geometryType === 'Point') {
      const coords = f.geometry.coordinates as number[];
      const lng = coords[0] || 0;
      const lat = coords[1] || 0;

      // Point record: shapeType (4 bytes) + X (8) + Y (8) = 20 bytes = 10 words
      const recordBuffer = new Uint8Array(20);
      const view = new DataView(recordBuffer.buffer);
      view.setInt32(0, 1, true); // Little Endian shapeType 1
      view.setFloat64(4, lng, true); // X
      view.setFloat64(12, lat, true); // Y

      recordHeadersAndData.push({
        recordNumber: recordNum,
        contentLengthWords: 10,
        shapeBuffer: recordBuffer,
      });
      shpContentLengthBytes += 8 + 20; // 8 bytes header + 20 bytes data
    } else if (geometryType === 'LineString') {
      const coords = f.geometry.coordinates as number[][];
      const numPoints = coords.length;
      const numParts = 1;
      const [bxMin, byMin, bxMax, byMax] = computeBoundingBox(coords);

      // PolyLine record:
      // shapeType (4) + Box (32) + NumParts (4) + NumPoints (4) + Parts (4*1) + Points (16 * numPoints)
      const dataSizeBytes = 4 + 32 + 4 + 4 + 4 + 16 * numPoints;
      const recordBuffer = new Uint8Array(dataSizeBytes);
      const view = new DataView(recordBuffer.buffer);

      view.setInt32(0, 3, true); // Shape type 3 (PolyLine)
      view.setFloat64(4, bxMin, true);
      view.setFloat64(12, byMin, true);
      view.setFloat64(20, bxMax, true);
      view.setFloat64(28, byMax, true);
      view.setInt32(36, numParts, true);
      view.setInt32(40, numPoints, true);
      view.setInt32(44, 0, true); // Part 0 offset

      let offset = 48;
      for (let p = 0; p < numPoints; p++) {
        view.setFloat64(offset, coords[p][0], true);
        view.setFloat64(offset + 8, coords[p][1], true);
        offset += 16;
      }

      recordHeadersAndData.push({
        recordNumber: recordNum,
        contentLengthWords: dataSizeBytes / 2,
        shapeBuffer: recordBuffer,
      });
      shpContentLengthBytes += 8 + dataSizeBytes;
    } else if (geometryType === 'Polygon') {
      const rings = f.geometry.coordinates as number[][][];
      let exteriorRing = rings && rings[0] ? rings[0] : [];
      exteriorRing = ensureClosedRing(exteriorRing);
      exteriorRing = ensureClockwise(exteriorRing);

      const numPoints = exteriorRing.length;
      const numParts = 1;
      const [bxMin, byMin, bxMax, byMax] = computeBoundingBox(exteriorRing);

      // Polygon record:
      // shapeType (4) + Box (32) + NumParts (4) + NumPoints (4) + Parts (4*1) + Points (16 * numPoints)
      const dataSizeBytes = 4 + 32 + 4 + 4 + 4 + 16 * numPoints;
      const recordBuffer = new Uint8Array(dataSizeBytes);
      const view = new DataView(recordBuffer.buffer);

      view.setInt32(0, 5, true); // Shape type 5 (Polygon)
      view.setFloat64(4, bxMin, true);
      view.setFloat64(12, byMin, true);
      view.setFloat64(20, bxMax, true);
      view.setFloat64(28, byMax, true);
      view.setInt32(36, numParts, true);
      view.setInt32(40, numPoints, true);
      view.setInt32(44, 0, true); // Part 0 index

      let offset = 48;
      for (let p = 0; p < numPoints; p++) {
        view.setFloat64(offset, exteriorRing[p][0], true);
        view.setFloat64(offset + 8, exteriorRing[p][1], true);
        offset += 16;
      }

      recordHeadersAndData.push({
        recordNumber: recordNum,
        contentLengthWords: dataSizeBytes / 2,
        shapeBuffer: recordBuffer,
      });
      shpContentLengthBytes += 8 + dataSizeBytes;
    }
  });

  // 1. Create SHP Buffer
  const shpFileSizeBytes = 100 + shpContentLengthBytes;
  const shpBuffer = new Uint8Array(shpFileSizeBytes);
  const shpView = new DataView(shpBuffer.buffer);

  // Write SHP Header (100 bytes)
  shpView.setInt32(0, 9994, false); // File Code (Big Endian)
  shpView.setInt32(24, shpFileSizeBytes / 2, false); // File Length in 16-bit words (Big Endian)
  shpView.setInt32(28, 1000, true); // Version (Little Endian)
  shpView.setInt32(32, shapeTypeNum, true); // Shape Type (Little Endian)
  shpView.setFloat64(36, minX, true);
  shpView.setFloat64(44, minY, true);
  shpView.setFloat64(52, maxX, true);
  shpView.setFloat64(60, maxY, true);

  // 2. Create SHX Buffer
  const shxFileSizeBytes = 100 + features.length * 8;
  const shxBuffer = new Uint8Array(shxFileSizeBytes);
  const shxView = new DataView(shxBuffer.buffer);

  // Write SHX Header (100 bytes)
  shxView.setInt32(0, 9994, false);
  shxView.setInt32(24, shxFileSizeBytes / 2, false);
  shxView.setInt32(28, 1000, true);
  shxView.setInt32(32, shapeTypeNum, true);
  shxView.setFloat64(36, minX, true);
  shxView.setFloat64(44, minY, true);
  shxView.setFloat64(52, maxX, true);
  shxView.setFloat64(60, maxY, true);

  // Write Records into SHP and Index into SHX
  let currentShpOffsetWords = 50; // 100 bytes / 2
  let shpWriteOffsetBytes = 100;
  let shxWriteOffsetBytes = 100;

  recordHeadersAndData.forEach((rec) => {
    // Write SHX Index Record (Offset words, Content length words)
    shxView.setInt32(shxWriteOffsetBytes, currentShpOffsetWords, false);
    shxView.setInt32(shxWriteOffsetBytes + 4, rec.contentLengthWords, false);
    shxWriteOffsetBytes += 8;

    // Write SHP Record Header (Record number Big Endian, Content length words Big Endian)
    shpView.setInt32(shpWriteOffsetBytes, rec.recordNumber, false);
    shpView.setInt32(shpWriteOffsetBytes + 4, rec.contentLengthWords, false);
    shpWriteOffsetBytes += 8;

    // Copy Shape data
    shpBuffer.set(rec.shapeBuffer, shpWriteOffsetBytes);
    shpWriteOffsetBytes += rec.shapeBuffer.length;

    // Advance word offset (Header is 4 words + content words)
    currentShpOffsetWords += 4 + rec.contentLengthWords;
  });

  return { shp: shpBuffer, shx: shxBuffer };
}

/**
 * Encodes ASCII string into fixed-width space padded buffer
 */
function encodeFieldText(text: string, length: number): Uint8Array {
  const buf = new Uint8Array(length);
  buf.fill(0x20); // space fill
  const enc = new TextEncoder();
  const bytes = enc.encode(text || '');
  for (let i = 0; i < Math.min(bytes.length, length); i++) {
    buf[i] = bytes[i];
  }
  return buf;
}

/**
 * Creates dBASE III (.dbf) binary attribute table
 */
function createDbf(features: GisFeature[], geometryType: GeometryType): Uint8Array {
  // Define standard attributes fields (max 10 chars field name for dBASE III standard)
  const fields: DbfField[] = [
    { name: 'ID', type: 'C', size: 24, decimals: 0 },
    { name: 'NAME', type: 'C', size: 50, decimals: 0 },
    { name: 'CATEGORY', type: 'C', size: 30, decimals: 0 },
    { name: 'SURVEYOR', type: 'C', size: 30, decimals: 0 },
    { name: 'DATE', type: 'C', size: 20, decimals: 0 },
    { name: 'STATUS', type: 'C', size: 15, decimals: 0 },
    { name: 'CONDITION', type: 'C', size: 20, decimals: 0 },
    { name: 'DESCRIPT', type: 'C', size: 100, decimals: 0 },
  ];

  if (geometryType === 'LineString') {
    fields.push({ name: 'LENGTH_M', type: 'N', size: 12, decimals: 2 });
    fields.push({ name: 'MATERIAL', type: 'C', size: 30, decimals: 0 });
  } else if (geometryType === 'Polygon') {
    fields.push({ name: 'AREA_M2', type: 'N', size: 14, decimals: 2 });
    fields.push({ name: 'PERIM_M', type: 'N', size: 12, decimals: 2 });
    fields.push({ name: 'LAND_TYPE', type: 'C', size: 30, decimals: 0 });
    fields.push({ name: 'OWNERSHIP', type: 'C', size: 30, decimals: 0 });
  } else if (geometryType === 'Point') {
    fields.push({ name: 'LATITUDE', type: 'N', size: 12, decimals: 6 });
    fields.push({ name: 'LONGITUDE', type: 'N', size: 12, decimals: 6 });
    fields.push({ name: 'ACCURACY_M', type: 'N', size: 8, decimals: 2 });
  }

  const numRecords = features.length;
  const numFields = fields.length;
  const headerLength = 32 + numFields * 32 + 1; // 32 byte header + 32 per field + 0x0D terminator
  const recordLength = 1 + fields.reduce((sum, f) => sum + f.size, 0); // 1 delete flag + fields
  const totalFileSize = headerLength + numRecords * recordLength + 1; // + 1 for EOF 0x1A

  const dbfBuffer = new Uint8Array(totalFileSize);
  const view = new DataView(dbfBuffer.buffer);

  const now = new Date();
  // DBF Header
  view.setUint8(0, 0x03); // dBASE III version
  view.setUint8(1, now.getFullYear() - 1900); // Year
  view.setUint8(2, now.getMonth() + 1); // Month
  view.setUint8(3, now.getDate()); // Day
  view.setUint32(4, numRecords, true); // Number of records (Little Endian)
  view.setUint16(8, headerLength, true); // Header length
  view.setUint16(10, recordLength, true); // Record length

  // Field Descriptors
  let fieldOffset = 32;
  fields.forEach((f) => {
    // Field name (0-10 bytes, null padded)
    const nameEnc = new TextEncoder().encode(f.name.toUpperCase());
    for (let i = 0; i < 11; i++) {
      dbfBuffer[fieldOffset + i] = i < nameEnc.length ? nameEnc[i] : 0;
    }
    // Field type
    dbfBuffer[fieldOffset + 11] = f.type.charCodeAt(0);
    // Field length
    dbfBuffer[fieldOffset + 16] = f.size;
    // Field decimal count
    dbfBuffer[fieldOffset + 17] = f.decimals;

    fieldOffset += 32;
  });

  // Header terminator
  dbfBuffer[32 + numFields * 32] = 0x0d;

  // Write record rows
  let recordOffset = headerLength;
  features.forEach((feat) => {
    // Delete flag: 0x20 = Valid record (not deleted)
    dbfBuffer[recordOffset] = 0x20;
    let colOffset = recordOffset + 1;

    const p = (feat.properties || {}) as Record<string, any>;

    fields.forEach((field) => {
      let rawVal = '';

      switch (field.name) {
        case 'ID':
          rawVal = feat.id || '';
          break;
        case 'NAME':
          rawVal = p.name || 'Unnamed';
          break;
        case 'CATEGORY':
          rawVal = p.category || '';
          break;
        case 'SURVEYOR':
          rawVal = p.surveyor || 'Surveyor';
          break;
        case 'DATE':
          rawVal = p.surveyDate || new Date().toISOString().split('T')[0];
          break;
        case 'STATUS':
          rawVal = p.status || 'Active';
          break;
        case 'CONDITION':
          rawVal = p.condition || '';
          break;
        case 'DESCRIPT':
          rawVal = p.description || p.remarks || '';
          break;
        case 'LENGTH_M':
          rawVal = (p.calculatedLength || 0).toFixed(2);
          break;
        case 'MATERIAL':
          rawVal = p.material || '';
          break;
        case 'AREA_M2':
          rawVal = (p.calculatedArea || 0).toFixed(2);
          break;
        case 'PERIM_M':
          rawVal = (p.calculatedPerimeter || 0).toFixed(2);
          break;
        case 'LAND_TYPE':
          rawVal = p.landType || '';
          break;
        case 'OWNERSHIP':
          rawVal = p.ownership || '';
          break;
        case 'LATITUDE':
          if (feat.geometry.type === 'Point') {
            rawVal = ((feat.geometry.coordinates as number[])[1] || 0).toFixed(6);
          }
          break;
        case 'LONGITUDE':
          if (feat.geometry.type === 'Point') {
            rawVal = ((feat.geometry.coordinates as number[])[0] || 0).toFixed(6);
          }
          break;
        case 'ACCURACY_M':
          rawVal = (feat.gps?.accuracy || 0).toFixed(2);
          break;
        default:
          rawVal = '';
      }

      // Format numeric or text
      let fieldBytes: Uint8Array;
      if (field.type === 'N') {
        const numStr = String(rawVal).padStart(field.size, ' ');
        fieldBytes = encodeFieldText(numStr, field.size);
      } else {
        fieldBytes = encodeFieldText(String(rawVal), field.size);
      }

      dbfBuffer.set(fieldBytes, colOffset);
      colOffset += field.size;
    });

    recordOffset += recordLength;
  });

  // End of file marker
  dbfBuffer[dbfBuffer.length - 1] = 0x1a;

  return dbfBuffer;
}

/**
 * Packages a Shapefile dataset into a zipped archive
 */
export async function createShapefileZip(
  features: GisFeature[],
  geometryType: GeometryType,
  layerName: string
): Promise<Blob> {
  const filtered = features.filter((f) => f.geometry.type === geometryType);
  const zip = new JSZip();

  if (filtered.length === 0) {
    // Add empty placeholder readme if no features
    zip.file('README.txt', `No ${geometryType} features were found for export in this dataset.`);
    return zip.generateAsync({ type: 'blob' });
  }

  const { shp, shx } = createShpAndShx(filtered, geometryType);
  const dbf = createDbf(filtered, geometryType);

  const cleanName = layerName.toLowerCase().replace(/[^a-z0-9_]/g, '_');

  zip.file(`${cleanName}.shp`, shp);
  zip.file(`${cleanName}.shx`, shx);
  zip.file(`${cleanName}.dbf`, dbf);
  zip.file(`${cleanName}.prj`, WGS84_PRJ);
  zip.file(`${cleanName}.cpg`, CODE_PAGE_CPG);

  // Add QGIS Readme instructions
  zip.file(
    'QGIS_README.txt',
    `GeoField Collector - ESRI Shapefile Package
Layer: ${layerName}
Geometry: ${geometryType}
Features: ${filtered.length}
CRS: EPSG:4326 (WGS 84)

How to open in QGIS:
1. Open QGIS Desktop.
2. Drag and drop ${cleanName}.shp into the QGIS Layer Panel (or use Layer -> Add Layer -> Add Vector Layer).
3. The geometry and attribute table (DBF) will render accurately with all survey attributes preserved.
`
  );

  return zip.generateAsync({ type: 'blob' });
}

/**
 * Creates unified ZIP archive containing separate shapefiles for Points, Lines, and Polygons
 */
export async function createAllLayersShapefileZip(features: GisFeature[]): Promise<Blob> {
  const masterZip = new JSZip();

  const pointFeatures = features.filter((f) => f.geometry.type === 'Point');
  const lineFeatures = features.filter((f) => f.geometry.type === 'LineString');
  const polyFeatures = features.filter((f) => f.geometry.type === 'Polygon');

  if (pointFeatures.length > 0) {
    const pointsFolder = masterZip.folder('points');
    const { shp, shx } = createShpAndShx(pointFeatures, 'Point');
    const dbf = createDbf(pointFeatures, 'Point');
    pointsFolder?.file('survey_points.shp', shp);
    pointsFolder?.file('survey_points.shx', shx);
    pointsFolder?.file('survey_points.dbf', dbf);
    pointsFolder?.file('survey_points.prj', WGS84_PRJ);
    pointsFolder?.file('survey_points.cpg', CODE_PAGE_CPG);
  }

  if (lineFeatures.length > 0) {
    const linesFolder = masterZip.folder('lines');
    const { shp, shx } = createShpAndShx(lineFeatures, 'LineString');
    const dbf = createDbf(lineFeatures, 'LineString');
    linesFolder?.file('survey_lines.shp', shp);
    linesFolder?.file('survey_lines.shx', shx);
    linesFolder?.file('survey_lines.dbf', dbf);
    linesFolder?.file('survey_lines.prj', WGS84_PRJ);
    linesFolder?.file('survey_lines.cpg', CODE_PAGE_CPG);
  }

  if (polyFeatures.length > 0) {
    const polyFolder = masterZip.folder('polygons');
    const { shp, shx } = createShpAndShx(polyFeatures, 'Polygon');
    const dbf = createDbf(polyFeatures, 'Polygon');
    polyFolder?.file('survey_polygons.shp', shp);
    polyFolder?.file('survey_polygons.shx', shx);
    polyFolder?.file('survey_polygons.dbf', dbf);
    polyFolder?.file('survey_polygons.prj', WGS84_PRJ);
    polyFolder?.file('survey_polygons.cpg', CODE_PAGE_CPG);
  }

  masterZip.file(
    'QGIS_PROJECT_GUIDE.txt',
    `GeoField Collector - Full GIS Survey Dataset Export
===================================================
Total Features: ${features.length}
- Points: ${pointFeatures.length}
- Lines: ${lineFeatures.length}
- Polygons: ${polyFeatures.length}
CRS: WGS 84 (EPSG:4326)

To inspect in QGIS:
1. Extract this zip file.
2. In QGIS, navigate to the extracted folders and drag *.shp files onto your canvas.
3. Open Attribute Tables to see all survey data and field measurements.
`
  );

  return masterZip.generateAsync({ type: 'blob' });
}
