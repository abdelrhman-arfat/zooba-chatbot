# RAG AI Agent Application — Folder Structure

This project is built on the **nex-starter-kit (BoardUI)** Next.js + TypeScript foundation and structured for the RAG AI Agent & Commerce/Support Proof of Concept.

## Directory Overview

```text
├── app/
│   ├── (app)/                      # Main application pages (Dashboard, KB, Chat, CRM, Support, Integrations, Settings)
│   │   ├── dashboard/
│   │   ├── knowledge-base/
│   │   ├── chat/
│   │   ├── products/
│   │   ├── orders/[id]/
│   │   ├── customers/[id]/
│   │   ├── support/[id]/
│   │   ├── integrations/
│   │   └── settings/
│   ├── api/                        # Next.js Route Handlers
│   │   ├── health/
│   │   ├── sources/                # File upload, URL ingestion, reprocess, CRUD
│   │   ├── chat/                   # Internal RAG chat & sessions
│   │   ├── public/chat/            # Public embeddable widget endpoints
│   │   ├── integrations/api-keys/  # API key management & embed code generation
│   │   ├── products/               # Product catalog CRUD
│   │   ├── categories/             # Product categories CRUD
│   │   ├── orders/                 # Orders CRUD, status updates, CSV/JSON export
│   │   ├── customers/              # Customers CRUD & CSV/JSON export
│   │   ├── webhooks/               # Webhook config, test, delivery logs
│   │   ├── webhook-deliveries/     # Delivery inspection & retry
│   │   └── support/tickets/        # Support tickets, messages, close
│   └── boardui/                    # Existing BoardUI reference templates & kit
├── components/
│   ├── application/                # BoardUI application-level components (agent-chat, etc.)
│   ├── base/                       # BoardUI base design system components
│   ├── custom/                     # BoardUI custom components
│   ├── foundations/                # Brand, direction, icons, scroll-fade
│   ├── ui/                         # Core UI primitives
│   └── modules/                    # Feature-specific UI modules for the RAG PoC
│       ├── dashboard/
│       ├── knowledge-base/
│       ├── chat/
│       ├── products/
│       ├── orders/
│       ├── customers/
│       ├── support/
│       ├── integrations/
│       └── webhooks/
├── lib/
│   ├── db/models/                  # MongoDB connection & collection models
│   ├── vector/                     # Qdrant client & collections (knowledge_chunks, product_vectors)
│   ├── queue/jobs/                 # Redis + BullMQ queue & job producers
│   ├── storage/                    # Object Storage / local file storage adapter
│   ├── ingestion/                  # Content ingestion pipeline
│   │   ├── extractors/             # PDF, DOCX, TXT, Markdown, HTML, single-page URL
│   │   ├── cleaners/               # Text & HTML main-content normalization
│   │   └── chunkers/               # Semantic chunking (400–800 tokens, overlap 50–100)
│   ├── ai/                         # Gemini + LangChain / LangGraph
│   │   ├── agent/                  # Stateful LangGraph workflow & intent/order state machines
│   │   ├── tools/                  # Agent tools (KB search, product search, orders, tickets, webhooks)
│   │   └── guardrails/             # Scope control, prompt-injection defense, refusal & abuse handling
│   ├── security/                   # API key hashing, domain allowlist, rate limit, SSRF, HMAC signing
│   ├── export/                     # UTF-8 CSV & JSON exporters for orders and customers
│   └── services/                   # Domain services
├── worker/
│   └── processors/                 # BullMQ background job processors (source, product, webhook, support)
├── embed/
│   ├── widget/                     # Embeddable JS widget source (outputs to public/agent.js)
│   └── wrappers/                   # React, Vue, Angular integration examples
├── stores/                         # Zustand client state stores
├── types/
│   └── domain/                     # Shared TypeScript types & Zod schemas
├── docker/                         # Dockerfiles for app & worker
└── docs/
    └── architecture/               # Architecture & folder structure documentation
```
