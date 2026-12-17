# Phase 3: Knowledge Base & Content Ingestion Pipeline

## 1. Goal & Scope
- **Requirements Covered**: Sections **5 (Knowledge Base), 6 (Content ingestion pipeline), 7.3–7.4 (Queue & Retry), 21 (Sources API), 24 (SSRF & file limits), 25 (Empty/corrupt/login-gated edge cases)**.
- **Deliverable**: File upload (PDF, DOCX, TXT, Markdown, HTML) and single-page HTTP/HTTPS URL ingestion; asynchronous BullMQ worker pipeline (`extract → clean → semantic chunk → embed → store in Qdrant knowledge_chunks → mark READY`); `Reprocess` and `Delete` (`source.delete_vectors`); and the Knowledge Base UI.

---

## 2. End-to-End Ingestion Flow

```mermaid
flowchart TD
    UI[Operator: Upload File or Enter URL] --> API[POST /api/sources/upload or /url]
    API --> Validate[Validate type/size OR SSRF/HTTP-HTTPS]
    Validate -->|Invalid| Err400[400 Bad Request - readable message]
    Validate -->|Valid| Save[Save file to storage + Source record PENDING]
    Save --> Enq[Enqueue BullMQ source.process - status QUEUED]
    Enq --> Resp[202 Accepted immediately]
    Enq --> Worker[Worker: source.process - status PROCESSING]
    Worker --> Extract[Extract text + metadata by source type]
    Extract --> Clean[Clean & normalize text - keep numbers/headings]
    Clean --> Chunk[Semantic chunk: 400-800 tokens, 80 overlap]
    Chunk --> Embed[Generate Gemini embeddings]
    Embed --> Qdrant[Upsert vectors + workspaceId/sourceId to knowledge_chunks]
    Qdrant --> Ready[Update chunkCount + status READY]
    Worker -->|Error| Retry{Attempts < 3?}
    Retry -->|Yes| Backoff[Exponential backoff retry]
    Retry -->|No| Failed[Set status FAILED + store processingError]
```

---

## 3. Folder Structure & File Ownership

```text
lib/
├── security/
│   └── ssrf-guard.ts                   # validateExternalUrl() - HTTP/HTTPS only, block private/loopback IPs
├── ingestion/
│   ├── types.ts                        # ExtractedSection, TextChunk, ChunkMetadata
│   ├── extractors/
│   │   ├── index.ts                    # Extractor registry by mimeType/sourceType (OCP)
│   │   ├── pdf-extractor.ts            # Extract text + pageNumber
│   │   ├── docx-extractor.ts           # Extract text + headings
│   │   ├── plain-extractor.ts          # TXT, Markdown, HTML
│   │   └── web-extractor.ts            # Single-page fetch (10s timeout, 5MB cap, main-content extraction)
│   ├── cleaners/
│   │   └── clean-text.ts               # Pure cleaning pipeline
│   └── chunkers/
│       └── semantic-chunker.ts         # Heading/paragraph-first chunker (600 target, 80 overlap)
├── vector/
│   └── knowledge-vectors.ts            # upsertKnowledgeChunks(), deleteKnowledgeBySource()
├── queue/jobs/
│   └── source.jobs.ts                  # enqueueSourceProcess(), enqueueSourceDeleteVectors()
└── services/
    └── source.service.ts               # createFileSource, createUrlSource, listSources, getSource, reprocessSource, deleteSource
worker/processors/
├── source-process.ts                   # Executes pipeline & updates processing_jobs + sources
└── source-delete-vectors.ts            # Deletes Qdrant points by sourceId + removes stored file
app/api/sources/
├── route.ts                            # GET /api/sources (search, type, status)
├── upload/route.ts                     # POST /api/sources/upload
├── url/route.ts                        # POST /api/sources/url
└── [id]/
    ├── route.ts                        # GET, DELETE /api/sources/:id
    └── reprocess/route.ts              # POST /api/sources/:id/reprocess
app/(app)/knowledge-base/page.tsx
components/modules/knowledge-base/
├── kb-sources-table.tsx                # Name, type, status badge, createdAt, chunkCount, actions
├── kb-upload-dialog.tsx                # Tabs: Upload File | Add URL
└── kb-source-details-drawer.tsx        # Metadata, processingError, job history
```

---

## 4. Detailed Logic, Small Functions & Edge Cases

### 4.1 Validation & Security (`lib/security/ssrf-guard.ts`)
- Allowed file types: `.pdf`, `.docx`, `.txt`, `.md`, `.html` (max size e.g. `10 MB`, configurable constant).
- `validateExternalUrl(rawUrl)`:
  1. Parse with `new URL(rawUrl)`; allow only `http:` and `https:`.
  2. Resolve hostname DNS / check IPv4 & IPv6 against private/loopback/link-local CIDRs (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `fc00::/7`).
  3. Block private networks when `NODE_ENV === "production"`.
  4. Enforce fetch timeout (`10_000ms`), max redirects (`3`), and max HTML size (`5 MB`).

### 4.2 Cleaning & Chunking (`clean-text.ts`, `semantic-chunker.ts`)
- **Cleaning**: Remove repeated headers/footers, navbars, cookie banners, scripts/styles, ads, social controls, excessive blank lines. **Preserve**: headings, paragraphs, lists, tables, prices, dates, percentages, legal clause numbers, version numbers.
- **Chunking**:
  - Defaults: `targetTokens: 600`, `overlapTokens: 80`, `minTokens: 400`, `maxTokens: 800`.
  - Split first by headings (`sectionTitle`), then paragraphs, then sentences (never cut mid-sentence unless a single sentence exceeds `maxTokens`).
  - Metadata stored per vector: `{ sourceId, workspaceId, sourceType, fileName, pageNumber, sectionTitle, chunkIndex, originalUrl }`.

### 4.3 Edge Cases
- **Empty / image-only / corrupt file**: Extractor returns empty text → fail job with `"No extractable text found in source."` (`status: FAILED`).
- **JS-only / login-gated web page**: Detect empty/login shell → fail with readable error.
- **Reprocess**: Deletes old Qdrant vectors for `sourceId` first, resets `chunkCount = 0`, sets `QUEUED`, enqueues `source.process`.
- **Delete**: Marks source `DELETED` (or removes record) and enqueues `source.delete_vectors` so Qdrant & local storage stay clean.

---

## 5. Clean Code Guard & Verification
- [ ] Extractor dispatch uses a `Record<SourceMimeType, Extractor>` map (no large `switch`).
- [ ] Text cleaning & chunking are pure functions (no DB/network side effects) with unit tests covering empty input, Arabic/Unicode text, and sentence boundaries.
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Upload a PDF & TXT file, add a single URL, watch status transition `QUEUED → PROCESSING → READY`, inspect chunks in Qdrant, test `Reprocess` and `Delete`.
