# Data Models & Storage

Zooba stores operational records in **MongoDB**, semantic embeddings in **Qdrant**, and background job state in **Redis (BullMQ)**.

---

## Entity-Relationship Overview

```mermaid
erDiagram
  workspaces ||--o{ sources : "owns"
  workspaces ||--o{ processed_files : "deduplicates"
  workspaces ||--o{ categories : "groups"
  workspaces ||--o{ products : "sells"
  workspaces ||--o{ services : "offers"
  workspaces ||--o{ customers : "tracks"
  workspaces ||--o{ orders : "fulfills"
  workspaces ||--o{ chat_sessions : "hosts"
  workspaces ||--o{ support_tickets : "manages"
  workspaces ||--o{ api_keys : "authorizes"
  workspaces ||--o{ webhooks : "notifies"

  sources ||--o{ processing_jobs : "tracked by"
  categories ||--o{ products : "categorizes"
  categories ||--o{ services : "categorizes"
  customers ||--o{ orders : "places"
  chat_sessions ||--o{ messages : "contains"
  api_keys ||--o{ chat_sessions : "authenticates"
  webhooks ||--o{ webhook_deliveries : "logs"
```

---

## 1. MongoDB Collections (`lib/db/models/`)

### Core & Ingestion

| Collection | Model File | Key Fields | Purpose |
| --- | --- | --- | --- |
| `workspaces` | [workspace.model.ts](../lib/db/models/workspace.model.ts) | `name`, `slug` | Multi-tenant workspace root |
| `sources` | [source.model.ts](../lib/db/models/source.model.ts) | `workspaceId`, `type` (`file` \| `url`), `name`, `url`, `filePath`, `fileHash`, `mimeType`, `status` (`PENDING`, `QUEUED`, `PROCESSING`, `READY`, `FAILED`, `DELETED`), `processingStage`, `chunkCount`, `totalChunks`, `processedChunks` | Knowledge Base documents and scraped web pages |
| `processing_jobs` | [processing-job.model.ts](../lib/db/models/processing-job.model.ts) | `workspaceId`, `sourceId`, `type`, `status`, `stage`, `attempts`, `error` | Tracks BullMQ ingestion progress per source |
| `processed_files` | [processed-file.model.ts](../lib/db/models/processed-file.model.ts) | `workspaceId`, `purpose` (`product_import` \| `knowledge_source`), `fileHash` (SHA-256), `fileName`, `fileSize`, `itemCount` | Stores SHA-256 hashes to ignore duplicate file uploads/imports |

### Catalog & Commerce

| Collection | Model File | Key Fields | Purpose |
| --- | --- | --- | --- |
| `categories` | [category.model.ts](../lib/db/models/category.model.ts) | `workspaceId`, `name`, `slug`, `description` | Shared categories for products and services |
| `products` | [product.model.ts](../lib/db/models/product.model.ts) | `workspaceId`, `categoryId`, `name`, `slug`, `price`, `currency`, `sku`, `status` (`ACTIVE` \| `INACTIVE`), `variants[]`, `imageUrl` | Physical/catalog products synced to Qdrant |
| `services` | [service.model.ts](../lib/db/models/service.model.ts) | `workspaceId`, `categoryId`, `name`, `slug`, `pricingType` (`FIXED` \| `STARTING_FROM` \| `CUSTOM_QUOTE`), `basePrice`, `currency`, `duration`, `deliverables[]`, `requirements[]`, `status` | Bookable or quote-based services synced to Qdrant |
| `customers` | [customer.model.ts](../lib/db/models/customer.model.ts) | `workspaceId`, `name`, `phone`, `email`, `address`, `city` | Customer profiles upserted during orders |
| `orders` | [order.model.ts](../lib/db/models/order.model.ts) | `workspaceId`, `customerId`, `orderNumber`, `idempotencyKey`, `items[]`, `subtotal`, `deliveryFee`, `total`, `currency`, `status` (`PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED`), `paymentStatus` (`UNPAID`, `PENDING`, `PAID`, `FAILED`), `paymentUrl`, `paidAt`, `customerSnapshot`, `shippingAddress`, `source`, `chatSessionId` | Confirmed customer orders from chat or dashboard |

### AI Chat & Support

| Collection | Model File | Key Fields | Purpose |
| --- | --- | --- | --- |
| `chat_sessions` | [chat-session.model.ts](../lib/db/models/chat-session.model.ts) | `workspaceId`, `apiKeyId`, `customerId`, `status` (`ACTIVE` \| `DISABLED` \| `ARCHIVED`), `rejectionCount`, `orderDraft` | Stores conversation state and guided order draft |
| `messages` | [message.model.ts](../lib/db/models/message.model.ts) | `sessionId`, `role` (`user` \| `assistant` \| `system`), `content`, `toolCalls[]`, `sources[]` | Ordered chat transcript with tool call logs & RAG citations |
| `support_tickets` | [support-ticket.model.ts](../lib/db/models/support-ticket.model.ts) | `workspaceId`, `ticketNumber`, `chatSessionId`, `orderId`, `subject`, `description`, `customerName`, `contact`, `status` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`), `priority` (`LOW`, `NORMAL`, `HIGH`, `URGENT`), `messages[]` | Customer support requests, service quotes, and custom product inquiries |

### Integrations & Webhooks

| Collection | Model File | Key Fields | Purpose |
| --- | --- | --- | --- |
| `api_keys` | [api-key.model.ts](../lib/db/models/api-key.model.ts) | `workspaceId`, `name`, `keyHash` (SHA-256), `keyPrefix` (`zb_pub_...`), `allowedDomains[]`, `isActive`, `lastUsedAt` | Public widget authentication and origin allowlist |
| `webhooks` | [webhook.model.ts](../lib/db/models/webhook.model.ts) | `workspaceId`, `name`, `url`, `secret`, `events[]`, `isActive` | Outbound webhook subscriptions |
| `webhook_deliveries` | [webhook-delivery.model.ts](../lib/db/models/webhook-delivery.model.ts) | `workspaceId`, `webhookId`, `eventType`, `payload`, `status`, `attempts`, `responseStatus`, `responseBodyPreview`, `error` | Delivery audit log and retry state |

---

## 2. Qdrant Vector Collections (`lib/vector/qdrant.ts`)

| Collection | Vector Source | Payload Metadata |
| --- | --- | --- |
| `knowledge_chunks` | Chunked text from Knowledge Base files & URLs | `workspaceId`, `sourceId`, `sourceName`, `pageNumber`, `originalUrl`, `sectionTitle`, `text` |
| `product_vectors` | `buildProductSearchText` (name, category, description, variants, price) | `workspaceId`, `productId`, `name`, `price`, `currency`, `status` |
| `service_vectors` | `buildServiceSearchText` (name, pricingType, deliverables, requirements) | `workspaceId`, `serviceId`, `name`, `pricingType`, `basePrice`, `currency`, `status` |

---

## 3. BullMQ Queues (`lib/queue/queues.ts`)

| Queue Name | Triggered By | Worker Handler |
| --- | --- | --- |
| `source.process` | Knowledge Base file upload, URL add, or reprocess | Extracts text, cleans, chunks, embeds with Gemini, upserts to `knowledge_chunks` |
| `source.delete_vectors` | Source deletion | Deletes all vectors for `sourceId` from `knowledge_chunks` |
| `product.embed` | Product create, update, or CSV/PDF import | Embeds product text and upserts to `product_vectors` |
| `product.delete_vector` | Product deletion | Deletes point from `product_vectors` |
| `service.embed` | Service create, update, or CSV/PDF import | Embeds service text and upserts to `service_vectors` |
| `service.delete_vector` | Service deletion | Deletes point from `service_vectors` |
| `order.webhook` | `order.created`, `order.paid`, `order.status_changed` | Signs payload with HMAC-SHA256 and delivers to active webhooks with retries |
| `support.notification` | Support ticket creation / updates | Dispatches support webhook notifications |
