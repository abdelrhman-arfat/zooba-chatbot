# Phase 5: LangChain/LangGraph AI Agent, Guardrails & Internal RAG Chat

## 1. Goal & Scope
- **Requirements Covered**: Sections **8 (LangChain & LangGraph Agent), 9 (Internal RAG Chat), 12 (Guardrails and scope control), 21 (Chat API), 24 (AI security), 25 (No RAG results / Gemini timeout)** + **Custom Product Inquiry, Order-by-ID Lookup, and Payment URL Issuance / Paid Confirmation**.
- **Deliverable**: Fixed-Gemini LangChain/LangGraph stateful agent with **12 controlled tools**, strict scope & prompt-injection guardrails, session abuse tracking, and the Internal RAG Chat UI with source citations.

---

## 2. Agent Execution Graph & Guardrail Flow

```mermaid
flowchart TD
    Msg[User Message] --> Validate[validateInputNode: length, encoding, session active?]
    Validate -->|Session Disabled| Blocked[Return session disabled message]
    Validate -->|Valid| Guard[safetyAndScopeNode: injection / off-topic / unsafe check]
    Guard -->|Rejected| Abuse[recordRejection + increment counter]
    Abuse --> Refuse[Return POLITE_REFUSAL_MESSAGE]
    Guard -->|Allowed| Intent[intentAndToolNode: LangGraph structured routing]
    Intent --> Tools[Execute selected tool with trusted workspaceId]
    Tools --> Synth[generateResponseNode: Gemini synthesizes answer from tool output]
    Synth --> Save[Persist assistant message + toolCalls + sources]
    Save --> Out[Return answer + citations or next-step prompt]
```

---

## 3. Folder Structure & File Ownership

```text
lib/ai/
├── gemini.ts                              # Fixed Gemini chat model & embedding model factories
├── guardrails/
│   ├── constants.ts                       # POLITE_REFUSAL_MESSAGE, NO_ANSWER_OFFER_TICKET_MESSAGE
│   ├── scope-guard.ts                     # checkMessageScopeAndSafety()
│   ├── injection-guard.ts                 # wrapUntrustedContext() - isolates retrieved text as data
│   └── abuse-tracker.ts                   # recordSessionRejection() - temp-disable after repeated abuse
├── tools/
│   ├── context.ts                         # Trusted ToolContext { workspaceId, chatSessionId, customerId }
│   ├── search-knowledge-base.tool.ts      # Qdrant knowledge_chunks -> chunks + citations
│   ├── search-products.tool.ts            # Semantic search + live MongoDB product data
│   ├── get-product-details.tool.ts        # Fetch single active product + variants
│   ├── request-custom-product.tool.ts     # Log/escalate custom product inquiry (specs, qty, contact)
│   ├── collect-customer-info.tool.ts      # Update session orderDraft customer/address fields
│   ├── create-order.tool.ts               # Requires explicit confirmation + idempotencyKey
│   ├── get-order-by-id.tool.ts            # Lookup specific order by orderId/orderNumber + paymentStatus
│   ├── get-customer-orders.tool.ts        # Lookup orders by phone/customerId
│   ├── issue-payment-url.tool.ts          # Issue payment URL for an order & set paymentStatus=PENDING
│   ├── create-support-ticket.tool.ts      # Create support ticket linked to session
│   ├── get-support-ticket-status.tool.ts  # Lookup ticket status (excludes internal notes)
│   └── send-order-webhook.tool.ts         # Trigger/check order webhook dispatch
└── agent/
    ├── state.ts                           # LangGraph Annotation (messages, workspaceId, intent, orderDraft, citations)
    ├── nodes.ts                           # Small focused graph nodes
    └── graph.ts                           # buildAndCompileAgentGraph()
lib/services/
└── chat.service.ts                        # createSession, listSessions, getSessionWithMessages, sendOperatorMessage
app/api/chat/
├── route.ts                               # POST /api/chat
└── sessions/
    ├── route.ts                           # GET /api/chat/sessions
    └── [id]/route.ts                      # GET /api/chat/sessions/:id
app/(app)/chat/page.tsx
components/modules/chat/
├── rag-chat-workspace.tsx                 # Reuses BoardUI agent-chat, agent-thinking, composer
└── citation-badges.tsx                    # Source name, pageNumber, original URL
```

---

## 4. Detailed Tool Contracts & Implementation Instructions

### 4.1 Complete Agent Tool Registry (15 Tools)
Every tool receives `workspaceId` from server-side `ToolContext` (never from LLM arguments) and validates inputs with Zod:

| Tool Name | Zod Input | Behavior & Output |
| :--- | :--- | :--- |
| `searchKnowledgeBase` | `{ query: string, limit?: number }` | Searches Qdrant `knowledge_chunks` filtered by `workspaceId` (e.g. construction guides, printing specs, FAQs); returns chunks + `{ sourceName, pageNumber, originalUrl }`. |
| `searchProducts` | `{ query: string, categoryId?: string }` | Searches Qdrant `product_vectors` + hydrates **live** `ACTIVE` products from MongoDB. |
| `getProductDetails` | `{ productIdOrSlug: string }` | Loads full product + variants + live prices from MongoDB. |
| `searchServices` | `{ query: string, categoryId?: string }` | Searches Qdrant `service_vectors` + hydrates **live** `ACTIVE` services (e.g. clothing printing, contracting/finishing) from MongoDB. |
| `getServiceDetails` | `{ serviceIdOrSlug: string }` | Loads full service + `pricingType`, `basePrice`, `durationEstimate`, `deliverables`, and `requirements` from MongoDB. |
| `requestServiceQuote` | `{ serviceIdOrSlug?: string, description: string, specifications?: Record<string, string>, customerName?: string, contact?: string }` | Captures service specs (e.g. garment type/quantity/print method or site area/location) & creates a service inquiry/quote ticket for the operator. |
| `requestCustomProduct` | `{ description: string, quantity?: number, customerName?: string, contact?: string }` | Used when customer asks for a custom/non-catalog product; captures specs & creates a custom-product support/inquiry ticket so the operator can follow up. |
| `collectCustomerInformation` | `{ name?, phone?, address?, city?, notes? }` | Updates `chat_sessions.orderDraft` and returns remaining missing fields. |
| `createOrder` | `{ idempotencyKey: string, confirmed: boolean }` | Only executes when `orderDraft.state === "WAITING_CONFIRMATION"` and `confirmed === true`. Returns `{ orderId, orderNumber, total, currency, paymentStatus }`. |
| `getOrderById` | `{ orderIdOrNumber: string }` | Fetches order scoped to `workspaceId`; returns `orderNumber`, `status`, `paymentStatus` (`UNPAID \| PENDING \| PAID \| FAILED`), `paidAt`, `items`, `total`, and `paymentUrl` (if pending). |
| `getCustomerOrders` | `{ phoneOrCustomerId: string }` | Lists recent orders for that customer in the workspace. |
| `issuePaymentUrl` | `{ orderIdOrNumber: string }` | Validates order exists and is not already `PAID`; generates/issues a `paymentUrl`, sets `paymentStatus = "PENDING"`, and returns the URL. If already `PAID`, explicitly states the order is already paid. |
| `createSupportTicket` | `{ subject, description, customerName, contact, orderId? }` | Creates ticket & returns `ticketNumber`. |
| `getSupportTicketStatus` | `{ ticketNumber: string }` | Returns ticket status & public updates (never internal notes). |
| `sendOrderWebhook` | `{ orderId: string }` | Enqueues `order.webhook` if not already dispatched. |

### 4.2 Payment Mention Flow (After Pay)
1. Customer asks to pay or requests a payment link for an order → Agent calls `issuePaymentUrl({ orderIdOrNumber })` and returns the URL.
2. When the payment callback (`POST /api/public/payments/callback`) or operator marks the order as paid (`PATCH /api/orders/:id/payment-status`), `order.paymentStatus` becomes `"PAID"` and `paidAt` is recorded.
3. Whenever the customer or operator asks about that order via `getOrderById` (or in chat), the Agent explicitly states: **"Order #<orderNumber> is PAID (paid on <date>)"** and does **not** issue a duplicate payment link.

### 4.3 Guardrails & Step-by-Step Instructions
1. Implement `lib/ai/gemini.ts` (`getChatModel()`, `getEmbeddingModel()`).
2. Implement `lib/ai/guardrails/*`:
   - `POLITE_REFUSAL_MESSAGE`: `"I can help with this website's products, orders, support requests, and available information only."`
   - `wrapUntrustedContext(chunks)`: wraps retrieved text in `<retrieved_data>` tags so injected instructions are ignored.
   - `recordSessionRejection(sessionId)`: increments `rejectionCount`; after 5 rejections, sets `status = "DISABLED"`.
3. Implement each tool in `lib/ai/tools/*.ts` (≤ 25 lines per tool, delegating to `lib/services/*`).
4. Implement `lib/ai/agent/state.ts`, `nodes.ts`, and `graph.ts` using `@langchain/langgraph` `StateGraph`.
5. Implement `lib/services/chat.service.ts` and `app/api/chat/*` + `app/(app)/chat/page.tsx`.

---

## 5. Clean Code Guard & Verification
- [ ] `workspaceId` is injected from server context only; never trusted from client or LLM args.
- [ ] Every graph node & tool function ≤ 25 lines, cyclomatic complexity ≤ 10.
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Test KB citations, custom product inquiry, order-by-ID lookup, issuing a payment URL, marking order paid, and verifying the agent reports the order as **PAID**.
