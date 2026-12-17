# Zooba AI Workspace Documentation

Welcome to the documentation for **Zooba**, a full-stack AI Workspace platform combining a **RAG Knowledge Base**, **Products & Services Catalog**, **Guided Order & Payment Flow**, **Support Ticketing**, **Embeddable Chat Widget**, and **Signed Webhooks**.

---

## Documentation Index

| Document | Description |
| --- | --- |
| [data-models.md](./data-models.md) | All MongoDB collections, Mongoose schemas, Qdrant vector collections, and BullMQ queues |
| [flows.md](./flows.md) | End-to-end visual diagrams and step-by-step explanations of every core system flow |
| [api-reference.md](./api-reference.md) | Complete index of internal dashboard APIs and public widget/payment APIs |
| [architecture/](./architecture/) | Architectural notes and system boundaries |
| [memory/](./memory/) | Frontend component, state-management, and UI memory |

---

## High-Level Architecture

```mermaid
flowchart LR
  User["Admin Dashboard / Embed Widget"] -->|HTTP / JSON| Next["Next.js App (Port 3000)"]
  Next -->|Read / Write| Mongo[("MongoDB 7")]
  Next -->|Enqueue Jobs| Redis[("Redis 7 + BullMQ")]
  Next -->|RAG & Catalog Search| Qdrant[("Qdrant Vector DB")]
  Next -->|Chat & Embeddings| Gemini["Google Gemini API"]
  Worker["BullMQ Worker Process"] -->|Consume Jobs| Redis
  Worker -->|Read / Update Status| Mongo
  Worker -->|Generate Embeddings| Gemini
  Worker -->|Upsert / Delete Vectors| Qdrant
  Worker -->|Signed Webhooks| External["External Webhook Endpoints"]
```

---

## Tech Stack

- **Frontend & API:** Next.js App Router, React, TypeScript, Tailwind CSS v4, BoardUI, TanStack Query, React Hook Form + Zod
- **AI & Orchestration:** LangGraph (`StateGraph`), LangChain (`@langchain/google-genai`), `gemini-2.5-flash` (chat), `gemini-embedding-001` (embeddings)
- **Databases & Queues:** MongoDB (Mongoose), Qdrant (vector search), Redis + BullMQ (async background worker)
- **Embeddable Widget:** Vanilla TypeScript bundled with `esbuild` into `public/agent.js` (`npm run build:widget`)

---

## Running Locally & with Docker

```bash
# Start full Docker stack (always binds app to port 3000)
./scripts/run.sh

# Force rebuild Docker images after code changes
./scripts/run.sh --build

# Or run locally in dev mode
npm run dev
npm run worker

# Standalone widget test page (http://127.0.0.1:4100/partner-program.html)
node widget-test/server.mjs
```
