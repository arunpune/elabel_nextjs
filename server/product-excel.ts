import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import { put } from '@vercel/blob';
import type { Ingredient, LabelIngredient, Product } from '@shared/schema';

export type SaveImageFn = (
  buffer: Buffer,
  originalName: string,
  contentType?: string,
) => Promise<string>;

export function createImageSaver(uploadsDir: string): SaveImageFn {
  return async (buffer: Buffer, originalName: string, contentType?: string) => {
    const ext = path.extname(originalName) || '.jpg';
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_') || `image${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN !== 'token') {
      const blob = await put(`products/${Date.now()}-${safeName}`, buffer, {
        access: 'public',
        token: process.env.BLOB_READ_WRITE_TOKEN,
        contentType,
      });
      return blob.url;
    }

    const filename = `image-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    await fs.promises.writeFile(path.join(uploadsDir, filename), buffer);
    return `/uploads/${filename}`;
  };
}

function resolveAbsoluteImageUrl(imageUrl: string | null | undefined, baseUrl: string): string {
  if (!imageUrl) return '';
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  if (imageUrl.startsWith('/')) {
    return `${baseUrl.replace(/\/$/, '')}${imageUrl}`;
  }
  return imageUrl;
}

function formatIngredientsText(ings: LabelIngredient[]): string {
  return ings
    .map((ing) => (ing.eNumber ? `${ing.name} (${ing.eNumber})` : ing.name))
    .join(', ');
}

function productToExportRecord(
  product: Product,
  ings: LabelIngredient[],
  baseUrl: string,
): Record<string, string | boolean> {
  return {
    Name: product.name || '',
    Brand: product.brand || '',
    'Net Volume': product.netVolume || '',
    Vintage: product.vintage || '',
    'Wine Type': product.wineType || '',
    'Sugar Content': product.sugarContent || '',
    Appellation: product.appellation || '',
    'Alcohol Content': product.alcoholContent || '',
    'Packaging Gases': product.packagingGases || '',
    'Portion Size': product.portionSize || '',
    'Energy kcal': product.kcal || '',
    'Energy kJ': product.kj || '',
    Fat: product.fat || '',
    Carbohydrates: product.carbohydrates || '',
    Saturates: product.saturates || '',
    Sugar: product.sugar || '',
    Protein: product.protein || '',
    Salt: product.salt || '',
    'Pregnancy Warning': Boolean(product.pregnancyWarning),
    'Age Warning': Boolean(product.ageWarning),
    'Driving Warning': Boolean(product.drivingWarning),
    Organic: Boolean(product.organic),
    Vegetarian: Boolean(product.vegetarian),
    Vegan: Boolean(product.vegan),
    'Operator Type': product.operatorType || '',
    'Operator Name': product.operatorName || '',
    'Operator Address': product.operatorAddress || '',
    'Operator Info': product.operatorInfo || '',
    'Country of Origin': product.countryOfOrigin || '',
    'Manufacturing Location': product.manufacturingLocation || '',
    'Manufacturing Address': product.manufacturingAddress || '',
    'Manufacturing City': product.manufacturingCity || '',
    'Manufacturing State': product.manufacturingState || '',
    'Manufacturing Country': product.manufacturingCountry || '',
    'Manufacturing Postal Code': product.manufacturingPostalCode || '',
    'Manufacturing Latitude': product.manufacturingLatitude || product.latitude || '',
    'Manufacturing Longitude': product.manufacturingLongitude || product.longitude || '',
    Latitude: product.latitude || product.manufacturingLatitude || '',
    Longitude: product.longitude || product.manufacturingLongitude || '',
    SKU: product.sku || '',
    EAN: product.ean || '',
    'External Link': product.externalLink || '',
    'Redirect Link': product.redirectLink || '',
    Ingredients: formatIngredientsText(ings),
    'Ingredients Data': ings.length
      ? JSON.stringify(
          ings.map((i) => ({
            name: i.name,
            category: i.category || undefined,
            eNumber: i.eNumber || undefined,
            allergens: i.allergens || [],
          })),
        )
      : '',
    'Image URL': resolveAbsoluteImageUrl(product.imageUrl, baseUrl),
  };
}

function detectExcelImageExt(
  urlOrPath: string,
  contentType?: string | null,
): 'jpeg' | 'png' | 'gif' | null {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('png')) return 'png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return 'jpeg';
  if (ct.includes('gif')) return 'gif';
  if (ct.includes('webp') || ct.includes('svg')) return null;

  const lower = urlOrPath.split('?')[0].toLowerCase();
  if (lower.endsWith('.png')) return 'png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'jpeg';
  if (lower.endsWith('.gif')) return 'gif';
  return null;
}

async function loadImageBufferForExport(
  imageUrl: string | null | undefined,
  uploadsDir: string,
): Promise<{ buffer: Buffer; extension: 'jpeg' | 'png' | 'gif' } | null> {
  if (!imageUrl) return null;

  try {
    if (imageUrl.startsWith('/uploads/')) {
      const localPath = path.join(uploadsDir, path.basename(imageUrl));
      if (!fs.existsSync(localPath)) return null;
      const ext = detectExcelImageExt(localPath);
      if (!ext) return null;
      const buffer = await fs.promises.readFile(localPath);
      return { buffer, extension: ext };
    }

    if (/^https?:\/\//i.test(imageUrl)) {
      const resp = await fetch(imageUrl, { signal: AbortSignal.timeout(4000) });
      if (!resp.ok) return null;
      const contentType = resp.headers.get('content-type');
      const ext = detectExcelImageExt(imageUrl, contentType);
      if (!ext) return null;
      const arr = await resp.arrayBuffer();
      if (arr.byteLength === 0 || arr.byteLength > 5 * 1024 * 1024) return null;
      return { buffer: Buffer.from(arr), extension: ext };
    }
  } catch {
    return null;
  }

  return null;
}

export async function exportProductsCsv(
  rows: Array<{ product: Product; ingredients: LabelIngredient[] }>,
  baseUrl: string,
): Promise<Buffer> {
  const records = rows.map(({ product, ingredients }) =>
    productToExportRecord(product, ingredients, baseUrl),
  );
  const worksheet = XLSX.utils.json_to_sheet(records);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  return Buffer.from('\uFEFF' + csv, 'utf8');
}

export async function exportProductsXlsx(
  rows: Array<{ product: Product; ingredients: LabelIngredient[] }>,
  allUserIngredients: Ingredient[],
  baseUrl: string,
  uploadsDir: string,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Products');

  const records = rows.map(({ product, ingredients }) =>
    productToExportRecord(product, ingredients, baseUrl),
  );

  const dataHeaders =
    records.length > 0
      ? Object.keys(records[0])
      : Object.keys(
          productToExportRecord(
            {
              id: 0,
              name: '',
            } as Product,
            [],
            baseUrl,
          ),
        );

  const headers = ['Image', ...dataHeaders];
  sheet.columns = headers.map((header) => ({
    header,
    key: header,
    width:
      header === 'Image'
        ? 14
        : header === 'Ingredients Data' || header === 'Image URL'
          ? 36
          : Math.max(header.length + 4, 18),
  }));

  sheet.getRow(1).font = { bold: true };

  // Fetch all product images in parallel (capped cleanly by short per-request timeout)
  const imageResults = await Promise.all(
    rows.map(({ product }) => loadImageBufferForExport(product.imageUrl, uploadsDir)),
  );

  for (let i = 0; i < rows.length; i++) {
    const excelRow = sheet.addRow({ Image: '', ...records[i] });
    const img = imageResults[i];
    if (img) {
      excelRow.height = 56;
      const imageId = workbook.addImage({
        buffer: img.buffer as any,
        extension: img.extension,
      });
      sheet.addImage(imageId, {
        tl: { col: 0, row: i + 1 },
        ext: { width: 64, height: 64 },
      });
    }
  }

  // Second sheet with user's ingredients metadata for full portability
  const ingSheet = workbook.addWorksheet('Ingredients');
  ingSheet.columns = [
    { header: 'Name', key: 'name', width: 24 },
    { header: 'Category', key: 'category', width: 18 },
    { header: 'E Number', key: 'eNumber', width: 14 },
    { header: 'Allergens', key: 'allergens', width: 24 },
    { header: 'Details', key: 'details', width: 32 },
  ];
  ingSheet.getRow(1).font = { bold: true };
  for (const ing of allUserIngredients) {
    ingSheet.addRow({
      name: ing.name,
      category: ing.category || '',
      eNumber: ing.eNumber || '',
      allergens: Array.isArray(ing.allergens) ? ing.allergens.join(', ') : '',
      details: ing.details || '',
    });
  }

  const out = await workbook.xlsx.writeBuffer();
  return Buffer.from(out);
}

const normalizeKey = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');

const FIELD_ALIASES: Record<string, string[]> = {
  name: ['name', 'productname'],
  brand: ['brand'],
  netVolume: ['netvolume', 'volume'],
  vintage: ['vintage', 'year'],
  wineType: ['winetype', 'type', 'winecategory'],
  sugarContent: ['sugarcontent', 'sugarlevel'],
  appellation: ['appellation', 'region'],
  alcoholContent: ['alcoholcontent', 'alcohol', 'abv'],
  packagingGases: ['packaginggases'],
  portionSize: ['portionsize'],
  kcal: ['energykcal', 'kcal'],
  kj: ['energykj', 'kj'],
  fat: ['fat'],
  carbohydrates: ['carbohydrates', 'carbs'],
  saturates: ['saturates'],
  sugar: ['sugar'],
  protein: ['protein'],
  salt: ['salt'],
  pregnancyWarning: ['pregnancywarning'],
  ageWarning: ['agewarning'],
  drivingWarning: ['drivingwarning'],
  organic: ['organic'],
  vegetarian: ['vegetarian'],
  vegan: ['vegan'],
  operatorType: ['operatortype'],
  operatorName: ['operatorname'],
  operatorAddress: ['operatoraddress'],
  operatorInfo: ['operatorinfo'],
  countryOfOrigin: ['countryoforigin', 'country'],
  manufacturingLocation: ['manufacturinglocation'],
  manufacturingAddress: ['manufacturingaddress'],
  manufacturingCity: ['manufacturingcity'],
  manufacturingState: ['manufacturingstate'],
  manufacturingCountry: ['manufacturingcountry'],
  manufacturingPostalCode: ['manufacturingpostalcode', 'postalcode'],
  manufacturingLatitude: ['manufacturinglatitude'],
  manufacturingLongitude: ['manufacturinglongitude'],
  latitude: ['latitude', 'lat'],
  longitude: ['longitude', 'lng', 'lon'],
  sku: ['sku', 'productcode'],
  ean: ['ean'],
  externalLink: ['externallink'],
  redirectLink: ['redirectlink'],
  imageUrl: ['imageurl', 'image'],
  ingredientsText: ['ingredients'],
  ingredientsData: ['ingredientsdata'],
};

export function extractMappedRow(rawRow: Record<string, unknown>): Record<string, unknown> {
  const byNorm = new Map<string, unknown>();
  for (const [key, val] of Object.entries(rawRow)) {
    byNorm.set(normalizeKey(key), val);
  }

  const mapped: Record<string, unknown> = {};
  for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
    for (const alias of aliases) {
      if (byNorm.has(alias)) {
        const val = byNorm.get(alias);
        if (val !== '' && val !== null && val !== undefined) {
          mapped[field] = val;
          break;
        }
      }
    }
  }
  return mapped;
}

export interface EmbeddedRowImage {
  buffer: Buffer;
  extension: string;
}

export async function extractWorkbookImagesAndSheetIngredients(
  fileBuffer: Buffer,
  originalname: string,
): Promise<{
  imagesByDataRow: Map<number, EmbeddedRowImage>;
  sheetIngredients: Array<{
    name: string;
    category?: string;
    eNumber?: string;
    allergens: string[];
    details?: string;
  }>;
}> {
  const imagesByDataRow = new Map<number, EmbeddedRowImage>();
  const sheetIngredients: Array<{
    name: string;
    category?: string;
    eNumber?: string;
    allergens: string[];
    details?: string;
  }> = [];

  const isXlsx =
    originalname.toLowerCase().endsWith('.xlsx') ||
    (fileBuffer.length >= 2 && fileBuffer[0] === 0x50 && fileBuffer[1] === 0x4b);
  if (!isXlsx) {
    return { imagesByDataRow, sheetIngredients };
  }

  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(fileBuffer as any);
    const productsSheet = workbook.worksheets[0];
    if (productsSheet) {
      for (const img of productsSheet.getImages()) {
        const rowIndex0 = Math.floor(img.range.tl.row);
        // Header row is 0; data row i in sheet_to_json corresponds to rowIndex0 = i + 1
        const dataIdx = rowIndex0 - 1;
        if (dataIdx < 0 || imagesByDataRow.has(dataIdx)) continue;
        const media = workbook.getImage(Number(img.imageId));
        if (media?.buffer) {
          imagesByDataRow.set(dataIdx, {
            buffer: Buffer.from(media.buffer as ArrayBuffer),
            extension: media.extension || 'png',
          });
        }
      }
    }

    const ingSheet = workbook.getWorksheet('Ingredients');
    if (ingSheet) {
      const headers: string[] = [];
      ingSheet.getRow(1).eachCell((cell, colNumber) => {
        headers[colNumber] = normalizeKey(String(cell.value || ''));
      });
      ingSheet.eachRow((row, rowNum) => {
        if (rowNum === 1) return;
        const rec: Record<string, string> = {};
        row.eachCell((cell, colNumber) => {
          const h = headers[colNumber];
          if (h) rec[h] = String(cell.value || '').trim();
        });
        if (rec.name) {
          sheetIngredients.push({
            name: rec.name,
            category: rec.category || undefined,
            eNumber: rec.enumber || undefined,
            allergens: rec.allergens
              ? rec.allergens
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : [],
            details: rec.details || undefined,
          });
        }
      });
    }
  } catch (err) {
    console.warn('Could not inspect XLSX media/ingredients:', err);
  }

  return { imagesByDataRow, sheetIngredients };
}

export async function importProductImage(
  embedded: EmbeddedRowImage | undefined,
  rawImageUrl: unknown,
  saveImage: SaveImageFn,
): Promise<string | undefined> {
  if (embedded?.buffer?.length) {
    try {
      const ext = embedded.extension === 'jpeg' ? 'jpg' : embedded.extension;
      return await saveImage(embedded.buffer, `imported.${ext}`, `image/${embedded.extension}`);
    } catch (err) {
      console.warn('Failed saving embedded Excel image:', err);
    }
  }

  const urlStr = typeof rawImageUrl === 'string' ? rawImageUrl.trim() : '';
  if (!urlStr || !/^https?:\/\//i.test(urlStr)) {
    return undefined;
  }

  try {
    const resp = await fetch(urlStr, { signal: AbortSignal.timeout(4000) });
    if (resp.ok) {
      const contentType = resp.headers.get('content-type') || '';
      if (contentType.startsWith('image/')) {
        const arr = await resp.arrayBuffer();
        if (arr.byteLength > 0 && arr.byteLength <= 5 * 1024 * 1024) {
          const urlPath = urlStr.split('?')[0];
          const filename = path.basename(urlPath) || 'imported.jpg';
          return await saveImage(Buffer.from(arr), filename, contentType);
        }
      }
    }
  } catch {
    // Fall back to external URL directly
  }

  return urlStr;
}

export function parseRowIngredientsInput(
  ingredientsData: unknown,
  ingredientsText: unknown,
): Array<{ name: string; category?: string; eNumber?: string; allergens: string[]; details?: string }> {
  if (typeof ingredientsData === 'string' && ingredientsData.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(ingredientsData);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item) => item && typeof item.name === 'string' && item.name.trim())
          .map((item) => ({
            name: String(item.name).trim(),
            category: typeof item.category === 'string' ? item.category : undefined,
            eNumber: typeof item.eNumber === 'string' ? item.eNumber : undefined,
            allergens: Array.isArray(item.allergens)
              ? item.allergens.map((a: unknown) => String(a).trim()).filter(Boolean)
              : [],
            details: typeof item.details === 'string' ? item.details : undefined,
          }));
      }
    } catch {
      // Fall back to text parsing
    }
  }

  if (typeof ingredientsText === 'string' && ingredientsText.trim()) {
    return ingredientsText
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean)
      .map((token) => {
        const match = token.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        if (match) {
          return {
            name: match[1].trim(),
            eNumber: match[2].trim(),
            allergens: [],
          };
        }
        return { name: token, allergens: [] };
      });
  }

  return [];
}
