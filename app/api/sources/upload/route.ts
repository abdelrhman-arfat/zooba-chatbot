import { NextResponse } from "next/server";
import { MAX_UPLOAD_FILE_BYTES } from "@/lib/ingestion/constants";
import {
  SourceValidationError,
  createFileSource,
} from "@/lib/services/source.service";
import { getOrCreateDefaultWorkspace } from "@/lib/services/workspace.service";

export const dynamic = "force-dynamic";

/**
 * POST /api/sources/upload
 * Accepts a multipart file upload (.pdf, .docx, .txt, .md, .html <= 10 MB) and enqueues ingestion.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const entry = formData.get("file");

    if (!(entry instanceof File)) {
      return NextResponse.json(
        { error: "A file field is required." },
        { status: 400 }
      );
    }

    if (entry.size > MAX_UPLOAD_FILE_BYTES) {
      return NextResponse.json(
        {
          error: `File exceeds maximum allowed size of ${Math.round(MAX_UPLOAD_FILE_BYTES / (1024 * 1024))} MB.`,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workspace = await getOrCreateDefaultWorkspace();

    const source = await createFileSource({
      workspaceId: String(workspace._id),
      fileName: entry.name,
      mimeType: entry.type,
      buffer,
    });

    return NextResponse.json({ source }, { status: 202 });
  } catch (error) {
    if (error instanceof SourceValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Failed to upload source";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
