# End-to-End System Flows

This guide illustrates how data moves through Zooba for every major feature.

---

## 1. Knowledge Base Ingestion Flow (File & URL)

```mermaid
sequenceDiagram
  actor Admin
  participant API as "Next.js API (/api/sources/*)"
  participant Mongo as "MongoDB (sources, processing_jobs)"
  participant Storage as "Local File Storage"
  participant Redis as "BullMQ (source.process)"
  participant Worker as "Worker Process"
  participant Gemini as "Gemini Embeddings"
  participant Qdrant as "Qdrant (knowledge_chunks)"

  Admin->>API: Upload file (.pdf/.docx/.txt/.md/.html) or submit URL
  alt File Upload
    API->>API: Compute SHA-256 fileHash
    API->>Mongo: Check active source with same fileHash
    alt Duplicate active file found
      API-->>Admin: Return existing source (ignored duplicate)
    else New file
      API->>Storage: Save buffer
      API->>Mongo: Create Source (PENDING) + ProcessingJob
      API->>Redis: Enqueue source.process
    end
  else URL Scrape
    API->>API: Validate HTTP/HTTPS URL
    API->>Mongo: Create Source (PENDING) + ProcessingJob
    API->>Redis: Enqueue source.process
  end

  Worker->>Redis: Consume source.process
  Worker->>Mongo: Stage = EXTRACTING
  Worker->>Worker: Extract text (PDF/DOCX/HTML/URL) & cleanText()
  Worker->>Mongo: Stage = CHUNKING
  Worker->>Worker: semanticChunk() into sections
  Worker->>Mongo: Stage = EMBEDDING
  Worker->>Gemini: Embed chunks (gemini-embedding-001)
  Worker->>Qdrant: Upsert points to knowledge_chunks
  Worker->>Mongo: Status = READY, Stage = COMPLETED
```

---

## 2. Catalog Import & File-Hash Deduplication Flow

Used by **Products** (`/api/products/extract`, `/api/products/import`) and **Services** (`/api/services/extract`, `/api/services/import`).

```mermaid
flowchart TD
  Upload["User selects CSV or PDF"] --> Extract["POST /api/products/extract"]
  Extract --> Hash["Compute SHA-256 fileHash"]
  Hash --> Check{"Exists in processed_files\n(workspaceId + purpose + fileHash)?"}
  Check -- Yes --> Ignore["Return alreadyProcessed: true\n(UI shows ignored banner)"]
  Check -- No --> Parse["Parse CSV / PDF\n(AI column mapping for CSV)"]
  Parse --> Preview["User reviews & selects rows"]
  Preview --> Import["POST /api/products/import"]
  Import --> DoubleCheck{"Hash already in\nprocessed_files?"}
  DoubleCheck -- Yes --> Skip["Return ignored: true"]
  DoubleCheck -- No --> Save["Create products in MongoDB\n+ Enqueue product.embed"]
  Save --> Record["Record fileHash in processed_files"]
```

---

## 3. AI Agent & RAG Chat Flow (Admin + Public Widget)

```mermaid
sequenceDiagram
  actor User as "Customer (Widget) / Operator (Dashboard)"
  participant Endpoint as "/api/public/chat/message or /api/chat"
  participant Guard as "Input & Scope Guardrails"
  participant Graph as "LangGraph (gemini-2.5-flash)"
  participant Tools as "15 Workspace Tools"
  participant Mongo as "MongoDB (chat_sessions, messages)"

  User->>Endpoint: Send message
  Endpoint->>Mongo: Verify session status (ACTIVE)
  Note over Endpoint,Mongo: Rejects DISABLED or ARCHIVED sessions (403)
  Endpoint->>Guard: validateInputNode -> safetyAndScopeNode
  alt Blocked (injection / off-topic)
    Guard->>Mongo: Increment rejectionCount (DISABLE at 5)
    Guard-->>User: Polite refusal message
  else Allowed
    Guard->>Graph: agentModelNode (with 25s timeout)
    loop Tool Calls (if needed)
      Graph->>Tools: searchKnowledgeBase / searchProducts / collectCustomerInformation / createOrder / etc.
      Tools-->>Graph: Structured JSON result
    end
    Graph->>Graph: Strip Markdown asterisks (* / **) for clean plain text
    Graph->>Mongo: Save assistant message + sources + toolCalls
    Graph-->>User: Final reply + citations
  end
```

### Session Archiving
- **Admin Dashboard:** Click **Archive** / **Unarchive** in the chat header (`POST /api/chat/sessions/:id/archive`) and toggle **Archived / All** in the sidebar (`GET /api/chat/sessions?includeArchived=true`).
- **Public Widget:** Click **Archive** in the widget header (`POST /api/public/chat/session/archive`) to archive the current session, clear `sessionStorage`, and start a fresh session.

---

## 4. Guided Order & Direct Payment Flow

```mermaid
stateDiagram-v2
  [*] --> NO_ORDER
  NO_ORDER --> COLLECTING_ITEMS: Product/service selected
  COLLECTING_ITEMS --> COLLECTING_CUSTOMER_DATA: Items valid
  COLLECTING_CUSTOMER_DATA --> COLLECTING_ADDRESS: Name & phone collected
  COLLECTING_ADDRESS --> WAITING_CONFIRMATION: Address & city collected
  WAITING_CONFIRMATION --> REVIEWING_ORDER: collectCustomerInformation(action="review")
  WAITING_CONFIRMATION --> CREATED: createOrder(confirmed=true)
  REVIEWING_ORDER --> CREATED: createOrder(confirmed=true)
  NO_ORDER --> CANCELLED: action="cancel"
  WAITING_CONFIRMATION --> CANCELLED: action="cancel"
```

### Payment Confirmation Paths
1. **Direct Signed Payment Link (`/pay/[orderNumber]?token=<hmac>`):**
   - Issued via `issueOrderPaymentUrl` (AI tool `issuePaymentUrl` or dashboard **Issue Payment Link**).
   - Opening `/pay/[orderNumber]?token=...` verifies the HMAC-SHA256 token and calls `markOrderAsPaid` directly:
     - `paymentStatus` → `PAID`, `paidAt` → timestamp
     - `status` (`PENDING` → `CONFIRMED`)
     - Posts confirmation message to linked chat session
     - Enqueues `order.paid` webhook
2. **Dashboard Operator Action:**
   - On `/orders/[id]`, clicking **Mark Paid** calls `POST /api/orders/:id/mark-paid`, running the same `markOrderAsPaid` flow.
3. **External Payment Callback:**
   - `POST /api/public/payments/callback` verifies `{ orderIdOrNumber, token, status }` and marks the order `PAID` or `FAILED`.

---

## 5. Support Ticket & Webhook Delivery Flow

- **Support Tickets:** Created via the AI (`createSupportTicket`, `requestServiceQuote`, `requestCustomProduct`) or dashboard (`/api/support/tickets`). Each ticket gets a unique `TKT-YYYYMMDD-XXXX` number and supports internal notes vs. customer-visible messages.
- **Webhooks:** Events (`order.created`, `order.paid`, `order.status_changed`, `support.ticket_created`, etc.) are enqueued to BullMQ, signed with `X-Zooba-Signature` (`HMAC-SHA256`), and recorded in `webhook_deliveries` with automatic retries on `5xx` or network errors.
