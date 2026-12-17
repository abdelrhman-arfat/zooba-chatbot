# Phase 1: Foundation, Infrastructure, Database Models & Runtime Core

## 1. Goal & Scope
- **Requirements Covered**: Sections **3 (Implementation rules), 4 (Initial workspace bootstrap), 7 (Technical RAG architecture), 20 (MongoDB collections), 23 (Docker Compose & env), 24 (Security basics)**.
- **Deliverable**: A fully bootable local & Dockerized infrastructure (`app`, `worker`, `mongodb`, `redis`, `qdrant`, optional `minio`), strict Zod-validated server configuration, all **14 MongoDB collections** (including `services` for offered services) with TypeScript models & indexes, **Qdrant** collection bootstrapper (`knowledge_chunks`, `product_vectors`, `service_vectors`), **Redis + BullMQ** queue/worker core, **local/object file storage**, **default workspace auto-provisioning** (`My Workspace`), and `/api/health`.
- **Non-Goals**: No SaaS subscriptions, plans, billing, or Google OAuth.

---

## 2. System Architecture & Startup Flow

```mermaid
flowchart TD
    Boot[App or Worker Boot] --> Env[parseServerEnv - Zod]
    Env -->|Invalid| FailFast[Throw EnvValidationError & Exit]
    Env -->|Valid| DB[connectDatabase - MongoDB]
    Env --> Redis[getRedisConnection - Redis/BullMQ]
    Env --> Qdrant[ensureQdrantCollections]
    DB --> WS[getOrCreateDefaultWorkspace]
    Qdrant --> Ready[Ready for HTTP / BullMQ Jobs]
    Redis --> Ready
```

### Runtime Separation
1. **Next.js App (`app`)**: Serves UI, synchronous reads/writes, and enqueues heavy work to BullMQ. Never runs text extraction, chunking, embedding, or webhook HTTP calls inside an HTTP request.
2. **Worker (`worker`)**: Single Node/TS process consuming BullMQ queues (`source.process`, `source.delete_vectors`, `product.embed`, `product.delete_vector`, `service.embed`, `service.delete_vector`, `order.webhook`, `support.notification`).

---

## 3. Folder Structure & File Ownership

```text
docker-compose.yml
.env.example
docker/
├── Dockerfile.app
└── Dockerfile.worker
lib/
├── config/
│   └── env.ts                          # Zod server env parser (cached singleton)
├── db/
│   ├── client.ts                       # MongoDB connection singleton (hot-reload safe)
│   ├── pagination.ts                   # Shared clampPagination(page, limit)
│   └── models/
│       ├── workspace.model.ts          # workspaces
│       ├── source.model.ts             # sources
│       ├── processing-job.model.ts     # processing_jobs
│       ├── product.model.ts            # products
│       ├── service.model.ts            # services (e.g., printing, contracting, consultations)
│       ├── category.model.ts           # categories
│       ├── customer.model.ts           # customers
│       ├── order.model.ts              # orders (includes paymentStatus, paymentUrl, paidAt)
│       ├── chat-session.model.ts       # chat_sessions
│       ├── message.model.ts            # messages
│       ├── api-key.model.ts            # api_keys
│       ├── webhook.model.ts            # webhooks
│       ├── webhook-delivery.model.ts   # webhook_deliveries
│       └── support-ticket.model.ts     # support_tickets
├── vector/
│   └── qdrant.ts                       # QdrantClient + ensureQdrantCollections()
├── queue/
│   ├── connection.ts                   # Shared IORedis connection options
│   └── queues.ts                       # Named BullMQ Queue registry & default retry policy
├── storage/
│   └── local-storage.ts                # FileStorage adapter (save, read, delete)
└── services/
    └── workspace.service.ts            # getOrCreateDefaultWorkspace, updateWorkspaceName
app/api/health/route.ts                 # GET /api/health
worker/index.ts                         # Worker process entrypoint + graceful SIGINT/SIGTERM
```

---

## 4. Detailed Contracts, Schemas & Implementation Instructions

### 4.1 Dependencies to Install (Verify in `package.json`)
- Runtime: `mongoose`, `ioredis`, `bullmq`, `@qdrant/js-client-rest`, `@langchain/core`, `@langchain/langgraph`, `@langchain/google-genai`, `pdf-parse`, `mammoth`, `cheerio`.
- Dev/Worker runner: `tsx` (for running `worker/index.ts`).

### 4.2 Environment Configuration (`lib/config/env.ts`)
```ts
const serverEnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1),
  MONGODB_URI: z.string().url(),
  REDIS_URL: z.string().url(),
  QDRANT_URL: z.string().url(),
  QDRANT_API_KEY: z.string().optional(),
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_BUCKET: z.string().default("zooba-uploads"),
  PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  PAYMENT_PROVIDER_SECRET: z.string().optional(),
});
```
- `getServerEnv()`: parses `process.env` once, caches result, throws explicit field-level errors on missing variables. Never import in `"use client"` files.

### 4.3 MongoDB Collections & Indexes (`lib/db/models/*`, Section 20)
Every model (except `workspaces` and `messages`) **must** have an indexed `workspaceId: ObjectId` field and `{ timestamps: true }`.

| Collection | Key Fields | Required Indexes |
| :--- | :--- | :--- |
| `workspaces` | `name` | `{ createdAt: 1 }` |
| `sources` | `workspaceId, type (file\|url), name, url, filePath, mimeType, status (PENDING\|QUEUED\|PROCESSING\|READY\|FAILED\|DELETED), processingError, chunkCount` | `{ workspaceId: 1, status: 1, createdAt: -1 }` |
| `processing_jobs` | `workspaceId, sourceId, type, status, attempts, error, startedAt, completedAt` | `{ workspaceId: 1, sourceId: 1, createdAt: -1 }` |
| `products` | `workspaceId, name, slug, description, shortDescription, price, currency, sku, categoryId, status (ACTIVE\|INACTIVE), variants[], imageUrl, metadata` | `{ workspaceId: 1, status: 1 }`, `{ workspaceId: 1, slug: 1 }` (unique) |
| `services` | `workspaceId, name, slug, description, shortDescription, pricingType (FIXED\|STARTING_FROM\|CUSTOM_QUOTE), basePrice, currency, durationEstimate, categoryId, status (ACTIVE\|INACTIVE), deliverables[], requirements[], imageUrl, metadata` | `{ workspaceId: 1, status: 1 }`, `{ workspaceId: 1, slug: 1 }` (unique) |
| `categories` | `workspaceId, name, slug, description, parentId` | `{ workspaceId: 1, slug: 1 }` (unique) |
| `customers` | `workspaceId, name, phone, email, addresses[]` | `{ workspaceId: 1, phone: 1 }` |
| `orders` | `workspaceId, customerId, orderNumber, idempotencyKey, items[], subtotal, deliveryFee, total, currency, status, paymentStatus (UNPAID\|PENDING\|PAID\|FAILED), paymentUrl, paidAt, customerSnapshot, shippingAddress, source, chatSessionId` | `{ workspaceId: 1, createdAt: -1 }`, `{ workspaceId: 1, orderNumber: 1 }` (unique), `{ workspaceId: 1, idempotencyKey: 1 }` (unique sparse) |
| `chat_sessions` | `workspaceId, apiKeyId, customerId, status (ACTIVE\|DISABLED), rejectionCount, orderDraft` | `{ workspaceId: 1, createdAt: -1 }` |
| `messages` | `sessionId, role (user\|assistant\|system\|tool), content, toolCalls[], sources[]` | `{ sessionId: 1, createdAt: 1 }` |
| `api_keys` | `workspaceId, name, keyHash, keyPrefix, allowedDomains[], status (ACTIVE\|REVOKED), lastUsedAt, revokedAt` | `{ keyHash: 1 }` (unique), `{ workspaceId: 1, status: 1 }` |
| `webhooks` | `workspaceId, name, url, events[], secret, status (ENABLED\|DISABLED)` | `{ workspaceId: 1, status: 1 }` |
| `webhook_deliveries` | `workspaceId, webhookId, eventId, eventType, requestUrl, requestHeadersSummary, requestPayload, responseStatus, responseBodyPreview, status, attempt, startedAt, completedAt, nextRetryAt, error` | `{ workspaceId: 1, webhookId: 1, createdAt: -1 }`, `{ eventId: 1 }` |
| `support_tickets` | `workspaceId, ticketNumber, customerId, orderId, chatSessionId, subject, description, priority, status, source, assignedTo, messages[], closedAt` | `{ workspaceId: 1, status: 1, createdAt: -1 }`, `{ workspaceId: 1, ticketNumber: 1 }` (unique) |

### 4.4 Step-by-Step Implementation Instructions
1. Create `lib/config/env.ts` and `.env.example`.
2. Create `lib/db/client.ts` using `globalThis.__mongooseCache` to prevent duplicate connections during Next.js HMR.
3. Implement all 13 Mongoose schemas in `lib/db/models/*` with typed interfaces and `models.<Name> || model(...)` export pattern.
4. Implement `lib/db/pagination.ts` with `clampPagination(page?: number, limit?: number): { page: number; limit: number; skip: number }`.
5. Implement `lib/vector/qdrant.ts` (`ensureAllQdrantCollections()` creates `knowledge_chunks`, `product_vectors`, and `service_vectors` with Cosine distance and `workspaceId` payload index).
6. Implement `lib/queue/connection.ts` and `lib/queue/queues.ts` with `attempts: 3`, exponential backoff (`2000ms`), and named queue getters.
7. Implement `lib/services/workspace.service.ts` (`getOrCreateDefaultWorkspace()` using atomic `findOneAndUpdate` upsert).
8. Implement `app/api/health/route.ts` probing MongoDB (`ping`), Redis (`PING`), and Qdrant (`getCollections`) with a `2000ms` timeout each; return `200` if all pass or `503` with per-service breakdown.
9. Create `worker/index.ts`, `docker/Dockerfile.app`, `docker/Dockerfile.worker`, and `docker-compose.yml` (`app`, `worker`, `mongodb`, `redis`, `qdrant`, optional `minio`).

---

## 5. Clean Code Guard & Verification
- [ ] All functions ≤ 20 lines, ≤ 4 parameters (use DTO objects for > 4 fields).
- [ ] Zero `catch` blocks returning fake `{ ok: true }` on connection failures.
- [ ] **Automated**: `npx tsc --noEmit`, `npm run lint`, unit test for `env.ts` & `clampPagination`.
- [ ] **Manual**: `docker compose up -d mongodb redis qdrant`, run `npm run dev` and `npx tsx worker/index.ts`, verify `GET /api/health` returns `200` and `My Workspace` is created once in MongoDB.
