import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { pdfExtractor } from "@/lib/ingestion/extractors/pdf-extractor";

export const PRODUCT_FIELD_KEYS = [
  "name",
  "price",
  "currency",
  "sku",
  "shortDescription",
  "description",
  "categoryName",
  "status",
  "variants",
  "imageUrl",
  "ignore",
] as const;

export type ProductFieldKey = (typeof PRODUCT_FIELD_KEYS)[number];

export interface ExtractedProductVariant {
  name: string;
  sku?: string;
  price?: number;
}

export interface ExtractedProduct {
  name: string;
  price: number;
  currency: string;
  sku?: string;
  shortDescription?: string;
  description?: string;
  categoryName?: string;
  status: "ACTIVE" | "INACTIVE";
  variants: ExtractedProductVariant[];
  imageUrl?: string;
}

export interface ProductExtractionResult {
  fileType: "csv" | "pdf";
  products: ExtractedProduct[];
  detectedColumns: string[];
  columnMapping: Record<string, ProductFieldKey>;
  rawRowsPreview: Array<Record<string, string>>;
  warnings: string[];
}

const HEADER_ALIASES: Record<Exclude<ProductFieldKey, "ignore">, string[]> = {
  name: [
    "name",
    "product",
    "productname",
    "title",
    "item",
    "itemname",
    "label",
    "اسم",
    "الاسم",
    "اسمالمنتج",
    "المنتج",
  ],
  price: [
    "price",
    "unitprice",
    "cost",
    "amount",
    "sellingprice",
    "rate",
    "retailprice",
    "السعر",
    "سعر",
    "التكلفة",
  ],
  currency: ["currency", "curr", "cur", "العملة"],
  sku: ["sku", "code", "itemcode", "barcode", "partnumber", "ref", "الكود", "رمز"],
  shortDescription: [
    "shortdescription",
    "summary",
    "subtitle",
    "brief",
    "tagline",
    "نبذة",
  ],
  description: [
    "description",
    "desc",
    "details",
    "body",
    "notes",
    "الوصف",
    "التفاصيل",
  ],
  categoryName: [
    "category",
    "categoryname",
    "group",
    "department",
    "collection",
    "type",
    "التصنيف",
    "الفئة",
    "القسم",
  ],
  status: ["status", "state", "active", "availability", "الحالة"],
  variants: [
    "variant",
    "variants",
    "options",
    "size",
    "sizes",
    "color",
    "colors",
    "المقاسات",
    "الألوان",
  ],
  imageUrl: ["image", "imageurl", "photo", "thumbnail", "img", "url", "الصورة"],
};

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s_\-./()]+/g, "");
}

function detectDelimiter(sample: string): string {
  const firstLine = sample.split(/\r?\n/, 1)[0] ?? "";
  const candidates = [",", ";", "\t", "|"];
  let best = ",";
  let bestCount = 0;

  for (const delim of candidates) {
    let count = 0;
    let inQuotes = false;
    for (const ch of firstLine) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === delim && !inQuotes) count += 1;
    }
    if (count > bestCount) {
      bestCount = count;
      best = delim;
    }
  }
  return best;
}

/**
 * Parses CSV text with automatic delimiter detection, BOM stripping, and RFC-4180 quotes.
 */
export function parseCsvRows(rawText: string): {
  headers: string[];
  rows: string[][];
} {
  const text = rawText.replace(/^\uFEFF/, "").trim();
  if (!text) return { headers: [], rows: [] };

  const delimiter = detectDelimiter(text);
  const matrix: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && next === "\n") i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) matrix.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) matrix.push(row);

  if (matrix.length === 0) return { headers: [], rows: [] };
  const [headers, ...rows] = matrix;
  return {
    headers: headers.map((h, idx) => h || `column_${idx + 1}`),
    rows,
  };
}

/**
 * Infers a dynamic mapping from arbitrary CSV headers to Zooba product fields.
 */
export function inferCsvColumnMapping(
  headers: string[]
): Record<string, ProductFieldKey> {
  const mapping: Record<string, ProductFieldKey> = {};
  const usedTargets = new Set<ProductFieldKey>();

  for (const header of headers) {
    const norm = normalizeHeader(header);
    let matched: ProductFieldKey = "ignore";

    for (const [fieldKey, aliases] of Object.entries(HEADER_ALIASES) as Array<
      [Exclude<ProductFieldKey, "ignore">, string[]]
    >) {
      if (aliases.includes(norm) && !usedTargets.has(fieldKey)) {
        matched = fieldKey;
        break;
      }
    }

    if (matched === "ignore") {
      for (const [fieldKey, aliases] of Object.entries(HEADER_ALIASES) as Array<
        [Exclude<ProductFieldKey, "ignore">, string[]]
      >) {
        if (
          !usedTargets.has(fieldKey) &&
          aliases.some((alias) => norm.includes(alias) && alias.length >= 3)
        ) {
          matched = fieldKey;
          break;
        }
      }
    }

    if (matched !== "ignore" && matched !== "variants") {
      usedTargets.add(matched);
    }
    mapping[header] = matched;
  }

  return mapping;
}

export function parsePriceAndCurrency(
  rawPrice: string | undefined,
  rawCurrency: string | undefined
): { price: number; currency: string } {
  const cleaned = (rawPrice ?? "").trim();
  const currencyMatch = cleaned.match(/\b(USD|EUR|GBP|EGP|SAR|AED|KWD)\b/i);
  const symbolCurrency = cleaned.includes("€")
    ? "EUR"
    : cleaned.includes("£")
      ? "GBP"
      : cleaned.includes("$")
        ? "USD"
        : undefined;

  // Handle European "49,50" vs US "1,299.50"
  let numericStr = cleaned.replace(/[^0-9.,-]/g, "");
  if (/^\d+,\d{1,2}$/.test(numericStr)) {
    numericStr = numericStr.replace(",", ".");
  } else {
    numericStr = numericStr.replace(/,/g, "");
  }

  const parsed = Number.parseFloat(numericStr);
  const price = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  const currency = (
    rawCurrency?.trim() ||
    currencyMatch?.[1] ||
    symbolCurrency ||
    "USD"
  )
    .toUpperCase()
    .slice(0, 10);

  return { price, currency };
}

function parseVariantsCell(raw: string | undefined): ExtractedProductVariant[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[|;,]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [label, pricePart] = part.split(":").map((s) => s.trim());
      const variantPrice = pricePart ? Number.parseFloat(pricePart) : undefined;
      return {
        name: label,
        ...(variantPrice !== undefined && Number.isFinite(variantPrice) && variantPrice >= 0
          ? { price: variantPrice }
          : {}),
      };
    })
    .filter((v) => v.name.length > 0);
}

/**
 * Extracts normalized products from any CSV buffer using dynamic or user-overridden column mapping.
 */
export function extractProductsFromCsv(
  buffer: Buffer,
  mappingOverride?: Record<string, ProductFieldKey>
): ProductExtractionResult {
  const { headers, rows } = parseCsvRows(buffer.toString("utf8"));
  const warnings: string[] = [];

  if (headers.length === 0 || rows.length === 0) {
    return {
      fileType: "csv",
      products: [],
      detectedColumns: headers,
      columnMapping: {},
      rawRowsPreview: [],
      warnings: ["CSV file has no data rows."],
    };
  }

  const inferred = inferCsvColumnMapping(headers);
  const columnMapping: Record<string, ProductFieldKey> = {
    ...inferred,
    ...mappingOverride,
  };

  const products: ExtractedProduct[] = [];
  const rawRowsPreview: Array<Record<string, string>> = [];

  for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
    const cells = rows[rIdx];
    const record: Record<string, string> = {};
    const fields: Partial<Record<Exclude<ProductFieldKey, "ignore">, string>> = {};

    headers.forEach((header, cIdx) => {
      const val = cells[cIdx] ?? "";
      record[header] = val;
      const target = columnMapping[header] ?? "ignore";
      if (target !== "ignore" && val) {
        fields[target] = fields[target] ? `${fields[target]}, ${val}` : val;
      }
    });

    if (rIdx < 5) rawRowsPreview.push(record);

    const name = fields.name?.trim();
    if (!name) {
      warnings.push(`Row ${rIdx + 2}: skipped because product name is empty.`);
      continue;
    }

    const { price, currency } = parsePriceAndCurrency(
      fields.price,
      fields.currency
    );
    const statusRaw = (fields.status ?? "").trim().toUpperCase();
    const status: "ACTIVE" | "INACTIVE" =
      statusRaw === "INACTIVE" || statusRaw === "FALSE" || statusRaw === "0"
        ? "INACTIVE"
        : "ACTIVE";

    products.push({
      name: name.slice(0, 160),
      price,
      currency,
      ...(fields.sku ? { sku: fields.sku.slice(0, 80) } : {}),
      ...(fields.shortDescription
        ? { shortDescription: fields.shortDescription.slice(0, 300) }
        : {}),
      ...(fields.description
        ? { description: fields.description.slice(0, 5000) }
        : {}),
      ...(fields.categoryName
        ? { categoryName: fields.categoryName.slice(0, 100) }
        : {}),
      status,
      variants: parseVariantsCell(fields.variants),
      ...(fields.imageUrl && /^https?:\/\//i.test(fields.imageUrl)
        ? { imageUrl: fields.imageUrl }
        : {}),
    });
  }

  return {
    fileType: "csv",
    products,
    detectedColumns: headers,
    columnMapping,
    rawRowsPreview,
    warnings,
  };
}

const pdfProductListSchema = z.object({
  products: z.array(
    z.object({
      name: z.string().min(1),
      price: z.number().min(0).default(0),
      currency: z.string().default("USD"),
      sku: z.string().optional(),
      shortDescription: z.string().optional(),
      description: z.string().optional(),
      categoryName: z.string().optional(),
      variants: z
        .array(
          z.object({
            name: z.string().min(1),
            price: z.number().min(0).optional(),
          })
        )
        .default([]),
    })
  ),
});

/**
 * Deterministic fallback parser for price-list style PDF text lines (e.g. "Hoodie - $49.50").
 */
export function parseProductsFromPlainText(text: string): ExtractedProduct[] {
  const products: ExtractedProduct[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 3);

  for (const line of lines) {
    // Match "Name - $49.50" or "Name | 49.50 USD" or "SKU123 | Name | $49.50"
    // Require either a separator (-, |, :) or a currency symbol/code so headings like "Catalog 2026" are ignored
    const priceMatch = line.match(
      /(?:[-–—|:]\s*([$€£]?\s*\d+(?:[.,]\d{1,2})?\s*(?:USD|EUR|GBP|EGP|SAR|AED)?)|([$€£]\s*\d+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?\s*(?:USD|EUR|GBP|EGP|SAR|AED)))\s*$/i
    );
    if (!priceMatch) continue;
    const matchedPriceText = priceMatch[1] ?? priceMatch[2] ?? priceMatch[0];

    const rawBeforePrice = line
      .slice(0, priceMatch.index)
      .replace(/[-–—|:\s]+$/, "")
      .trim();
    if (!rawBeforePrice) continue;

    const parts = rawBeforePrice.split("|").map((p) => p.trim()).filter(Boolean);
    const hasSkuPrefix = parts.length >= 2 && /^[A-Z0-9_-]{3,20}$/i.test(parts[0]);
    const sku = hasSkuPrefix ? parts[0] : undefined;
    const name = hasSkuPrefix ? parts.slice(1).join(" - ") : rawBeforePrice;
    const { price, currency } = parsePriceAndCurrency(matchedPriceText, undefined);

    products.push({
      name: name.slice(0, 160),
      price,
      currency,
      ...(sku ? { sku } : {}),
      status: "ACTIVE",
      variants: [],
    });
  }

  return products;
}

/**
 * Extracts structured products from a PDF catalog using Gemini (when configured) with text fallback.
 */
export async function extractProductsFromPdf(
  buffer: Buffer
): Promise<ProductExtractionResult> {
  const extracted = await pdfExtractor.extract(buffer);
  const fullText = extracted.sections.map((s) => s.text).join("\n\n").trim();
  const warnings: string[] = [];

  if (!fullText) {
    return {
      fileType: "pdf",
      products: [],
      detectedColumns: [],
      columnMapping: {},
      rawRowsPreview: [],
      warnings: ["No readable text found in PDF."],
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const hasRealKey =
    Boolean(apiKey) &&
    !apiKey!.startsWith("your_") &&
    apiKey !== "dummy-e2e-placeholder";

  if (hasRealKey) {
    try {
      const model = new ChatGoogleGenerativeAI({
        apiKey,
        model: "gemini-2.5-flash",
        temperature: 0,
      }).withStructuredOutput(pdfProductListSchema);

      const response = await model.invoke([
        [
          "system",
          "Extract all products, pricing, SKUs, categories, descriptions, and variants from the provided catalog text. Return 0 for price only if unlisted.",
        ],
        ["human", fullText.slice(0, 30000)],
      ]);

      return {
        fileType: "pdf",
        products: response.products.map((item) => ({
          name: item.name.slice(0, 160),
          price: item.price ?? 0,
          currency: item.currency || "USD",
          sku: item.sku,
          shortDescription: item.shortDescription,
          description: item.description,
          categoryName: item.categoryName,
          status: "ACTIVE",
          variants: item.variants ?? [],
        })),
        detectedColumns: [],
        columnMapping: {},
        rawRowsPreview: [],
        warnings,
      };
    } catch (error) {
      warnings.push(
        `AI PDF extraction fallback used: ${error instanceof Error ? error.message : "unknown error"}`
      );
    }
  } else {
    warnings.push(
      "GEMINI_API_KEY is not configured; used deterministic line-item PDF parser."
    );
  }

  return {
    fileType: "pdf",
    products: parseProductsFromPlainText(fullText),
    detectedColumns: [],
    columnMapping: {},
    rawRowsPreview: [],
    warnings,
  };
}
