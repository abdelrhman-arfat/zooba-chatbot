import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { pdfExtractor } from "@/lib/ingestion/extractors/pdf-extractor";
import {
  parseCsvRows,
  parsePriceAndCurrency,
  parseProductsFromPlainText,
} from "@/lib/ingestion/product-extractor";

export const SERVICE_FIELD_KEYS = [
  "name",
  "pricingType",
  "basePrice",
  "currency",
  "durationEstimate",
  "shortDescription",
  "description",
  "categoryName",
  "status",
  "deliverables",
  "requirements",
  "imageUrl",
  "ignore",
] as const;

export type ServiceFieldKey = (typeof SERVICE_FIELD_KEYS)[number];

export interface ExtractedService {
  name: string;
  pricingType: "FIXED" | "STARTING_FROM" | "CUSTOM_QUOTE";
  basePrice?: number;
  currency: string;
  durationEstimate?: string;
  shortDescription?: string;
  description?: string;
  categoryName?: string;
  status: "ACTIVE" | "INACTIVE";
  deliverables: string[];
  requirements: string[];
  imageUrl?: string;
}

export interface ServiceExtractionResult {
  fileType: "csv" | "pdf";
  services: ExtractedService[];
  detectedColumns: string[];
  columnMapping: Record<string, ServiceFieldKey>;
  rawRowsPreview: Array<Record<string, string>>;
  warnings: string[];
}

const SERVICE_HEADER_ALIASES: Record<Exclude<ServiceFieldKey, "ignore">, string[]> = {
  name: [
    "name",
    "service",
    "servicename",
    "title",
    "item",
    "الخدمة",
    "اسمالخدمة",
    "الاسم",
  ],
  pricingType: [
    "pricingtype",
    "pricing",
    "pricetype",
    "model",
    "نوعالتسعير",
    "التسعير",
  ],
  basePrice: [
    "baseprice",
    "price",
    "cost",
    "rate",
    "amount",
    "startingprice",
    "السعر",
    "التكلفة",
  ],
  currency: ["currency", "curr", "cur", "العملة"],
  durationEstimate: [
    "durationestimate",
    "duration",
    "timeline",
    "turnaround",
    "eta",
    "المدة",
  ],
  shortDescription: ["shortdescription", "summary", "subtitle", "brief", "نبذة"],
  description: ["description", "desc", "details", "notes", "الوصف", "التفاصيل"],
  categoryName: ["category", "categoryname", "group", "department", "التصنيف", "الفئة"],
  status: ["status", "state", "active", "الحالة"],
  deliverables: ["deliverables", "outputs", "includes", "المخرجات"],
  requirements: ["requirements", "prerequisites", "inputs", "المتطلبات"],
  imageUrl: ["image", "imageurl", "photo", "thumbnail", "img", "url", "الصورة"],
};

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s_\-./()]+/g, "");
}

/**
 * Infers a dynamic mapping from arbitrary CSV headers to Zooba service fields.
 */
export function inferServiceCsvMapping(
  headers: string[]
): Record<string, ServiceFieldKey> {
  const mapping: Record<string, ServiceFieldKey> = {};
  const usedTargets = new Set<ServiceFieldKey>();

  for (const header of headers) {
    const norm = normalizeHeader(header);
    let matched: ServiceFieldKey = "ignore";

    for (const [fieldKey, aliases] of Object.entries(SERVICE_HEADER_ALIASES) as Array<
      [Exclude<ServiceFieldKey, "ignore">, string[]]
    >) {
      if (aliases.includes(norm) && !usedTargets.has(fieldKey)) {
        matched = fieldKey;
        break;
      }
    }

    if (matched === "ignore") {
      for (const [fieldKey, aliases] of Object.entries(SERVICE_HEADER_ALIASES) as Array<
        [Exclude<ServiceFieldKey, "ignore">, string[]]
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

    if (matched !== "ignore") {
      usedTargets.add(matched);
    }
    mapping[header] = matched;
  }

  return mapping;
}

function splitListCell(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[|;,]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizePricingType(
  rawType: string | undefined,
  rawPrice: string | undefined,
  parsedPrice: number
): { pricingType: "FIXED" | "STARTING_FROM" | "CUSTOM_QUOTE"; basePrice?: number } {
  const upper = (rawType ?? "").trim().toUpperCase().replace(/\s+/g, "_");
  const priceText = (rawPrice ?? "").trim().toLowerCase();

  if (
    upper === "CUSTOM_QUOTE" ||
    upper === "QUOTE" ||
    upper === "CUSTOM" ||
    priceText === "quote" ||
    priceText === "custom" ||
    (!rawType && !priceText)
  ) {
    return { pricingType: "CUSTOM_QUOTE" };
  }

  if (upper === "STARTING_FROM" || upper === "FROM" || priceText.includes("from")) {
    return { pricingType: "STARTING_FROM", basePrice: parsedPrice };
  }

  return { pricingType: "FIXED", basePrice: parsedPrice };
}

/**
 * Extracts normalized services from any CSV buffer using dynamic or user-overridden column mapping.
 */
export function extractServicesFromCsv(
  buffer: Buffer,
  mappingOverride?: Record<string, ServiceFieldKey>
): ServiceExtractionResult {
  const { headers, rows } = parseCsvRows(buffer.toString("utf8"));
  const warnings: string[] = [];

  if (headers.length === 0 || rows.length === 0) {
    return {
      fileType: "csv",
      services: [],
      detectedColumns: headers,
      columnMapping: {},
      rawRowsPreview: [],
      warnings: ["CSV file has no data rows."],
    };
  }

  const inferred = inferServiceCsvMapping(headers);
  const columnMapping: Record<string, ServiceFieldKey> = {
    ...inferred,
    ...mappingOverride,
  };

  const services: ExtractedService[] = [];
  const rawRowsPreview: Array<Record<string, string>> = [];

  for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
    const cells = rows[rIdx];
    const record: Record<string, string> = {};
    const fields: Partial<Record<Exclude<ServiceFieldKey, "ignore">, string>> = {};

    headers.forEach((header, cIdx) => {
      const val = cells[cIdx] ?? "";
      record[header] = val;
      const target = columnMapping[header] ?? "ignore";
      if (target !== "ignore" && val) {
        fields[target] = fields[target] ? `${fields[target]} | ${val}` : val;
      }
    });

    if (rIdx < 5) rawRowsPreview.push(record);

    const name = fields.name?.trim();
    if (!name) {
      warnings.push(`Row ${rIdx + 2}: skipped because service name is empty.`);
      continue;
    }

    const { price, currency } = parsePriceAndCurrency(
      fields.basePrice,
      fields.currency
    );
    const { pricingType, basePrice } = normalizePricingType(
      fields.pricingType,
      fields.basePrice,
      price
    );

    const statusRaw = (fields.status ?? "").trim().toUpperCase();
    const status: "ACTIVE" | "INACTIVE" =
      statusRaw === "INACTIVE" || statusRaw === "FALSE" || statusRaw === "0"
        ? "INACTIVE"
        : "ACTIVE";

    services.push({
      name: name.slice(0, 160),
      pricingType,
      ...(basePrice !== undefined ? { basePrice } : {}),
      currency,
      ...(fields.durationEstimate
        ? { durationEstimate: fields.durationEstimate.slice(0, 120) }
        : {}),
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
      deliverables: splitListCell(fields.deliverables),
      requirements: splitListCell(fields.requirements),
      ...(fields.imageUrl && /^https?:\/\//i.test(fields.imageUrl)
        ? { imageUrl: fields.imageUrl }
        : {}),
    });
  }

  return {
    fileType: "csv",
    services,
    detectedColumns: headers,
    columnMapping,
    rawRowsPreview,
    warnings,
  };
}

const pdfServiceListSchema = z.object({
  services: z.array(
    z.object({
      name: z.string().min(1),
      pricingType: z
        .enum(["FIXED", "STARTING_FROM", "CUSTOM_QUOTE"])
        .default("FIXED"),
      basePrice: z.number().min(0).optional(),
      currency: z.string().default("USD"),
      durationEstimate: z.string().optional(),
      shortDescription: z.string().optional(),
      description: z.string().optional(),
      categoryName: z.string().optional(),
      deliverables: z.array(z.string()).default([]),
      requirements: z.array(z.string()).default([]),
    })
  ),
});

/**
 * Extracts structured services from a PDF catalog using Gemini (when configured) with text fallback.
 */
export async function extractServicesFromPdf(
  buffer: Buffer
): Promise<ServiceExtractionResult> {
  const extracted = await pdfExtractor.extract(buffer);
  const fullText = extracted.sections.map((s) => s.text).join("\n\n").trim();
  const warnings: string[] = [];

  if (!fullText) {
    return {
      fileType: "pdf",
      services: [],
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
      }).withStructuredOutput(pdfServiceListSchema);

      const response = await model.invoke([
        [
          "system",
          "Extract all offered services, pricingType (FIXED, STARTING_FROM, or CUSTOM_QUOTE), basePrice, durationEstimate, deliverables, requirements, and categories from the catalog text.",
        ],
        ["human", fullText.slice(0, 30000)],
      ]);

      return {
        fileType: "pdf",
        services: response.services.map((item) => ({
          name: item.name.slice(0, 160),
          pricingType: item.pricingType ?? "FIXED",
          basePrice:
            item.pricingType === "CUSTOM_QUOTE"
              ? undefined
              : (item.basePrice ?? 0),
          currency: item.currency || "USD",
          durationEstimate: item.durationEstimate,
          shortDescription: item.shortDescription,
          description: item.description,
          categoryName: item.categoryName,
          status: "ACTIVE",
          deliverables: item.deliverables ?? [],
          requirements: item.requirements ?? [],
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

  const fallback = parseProductsFromPlainText(fullText);
  return {
    fileType: "pdf",
    services: fallback.map((p) => ({
      name: p.name,
      pricingType: "FIXED",
      basePrice: p.price,
      currency: p.currency,
      status: "ACTIVE",
      deliverables: [],
      requirements: [],
    })),
    detectedColumns: [],
    columnMapping: {},
    rawRowsPreview: [],
    warnings,
  };
}
