import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_UPLOAD_FILE_BYTES } from "@/lib/ingestion/constants";
import { inferCsvMappingWithAi } from "@/lib/ingestion/ai-csv-mapper";
import {
  SERVICE_FIELD_KEYS,
  extractServicesFromCsv,
  extractServicesFromPdf,
  type ServiceFieldKey,
} from "@/lib/ingestion/service-extractor";

export const dynamic = "force-dynamic";

const mappingSchema = z.record(z.string(), z.enum(SERVICE_FIELD_KEYS));

/**
 * POST /api/services/extract
 * Extracts preview services from a CSV (with dynamic column mapping) or PDF catalog.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const entry = formData.get("file");

    if (!(entry instanceof File)) {
      return NextResponse.json(
        { error: "A .csv or .pdf file is required." },
        { status: 400 }
      );
    }

    if (entry.size > MAX_UPLOAD_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum allowed size of 10 MB." },
        { status: 400 }
      );
    }

    const lowerName = entry.name.toLowerCase();
    const isCsv = lowerName.endsWith(".csv") || entry.type.includes("csv");
    const isPdf = lowerName.endsWith(".pdf") || entry.type === "application/pdf";

    if (!isCsv && !isPdf) {
      return NextResponse.json(
        { error: "Only .csv and .pdf files are supported." },
        { status: 400 }
      );
    }

    let mappingOverride: Record<string, ServiceFieldKey> | undefined;
    const rawMapping = formData.get("columnMapping");
    if (typeof rawMapping === "string" && rawMapping.trim()) {
      const parsedMap = mappingSchema.safeParse(JSON.parse(rawMapping));
      if (!parsedMap.success) {
        return NextResponse.json(
          { error: "Invalid columnMapping payload." },
          { status: 400 }
        );
      }
      mappingOverride = parsedMap.data;
    }

    const buffer = Buffer.from(await entry.arrayBuffer());
    let result = isCsv
      ? extractServicesFromCsv(buffer, mappingOverride)
      : await extractServicesFromPdf(buffer);

    if (isCsv && !mappingOverride && result.detectedColumns.length > 0) {
      const aiMapping = await inferCsvMappingWithAi({
        headers: result.detectedColumns,
        sampleRows: result.rawRowsPreview,
        currentMapping: result.columnMapping,
        allowedKeys: SERVICE_FIELD_KEYS,
      });
      if (JSON.stringify(aiMapping) !== JSON.stringify(result.columnMapping)) {
        result = extractServicesFromCsv(buffer, aiMapping);
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to extract services";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
