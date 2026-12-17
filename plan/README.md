# RAG AI Agent Application — Modular Implementation Plan

This folder breaks [RAG AI Agent Application — Proof of Concept Requirements.md](../RAG%20AI%20Agent%20Application%20%E2%80%94%20Proof%20of%20Concept%20Requirements.md) into **10 small, incremental phases** built on the `nex-starter-kit` (BoardUI) Next.js + TypeScript foundation.

## Phase Index

| Phase | File | Scope | Depends On |
| :--- | :--- | :--- | :--- |
| **1** | [phase-01-foundation-infra.md](./phase-01-foundation-infra.md) | Docker Compose, Env (Zod), MongoDB (14 collections incl. `services`), Qdrant, Redis/BullMQ, Storage, Default Workspace, `/api/health` | — |
| **2** | [phase-02-app-shell-dashboard.md](./phase-02-app-shell-dashboard.md) | BoardUI App Shell, navigation (incl. Services), `My Workspace` entry, Dashboard KPIs & Settings | Phase 1 |
| **3** | [phase-03-knowledge-base-ingestion.md](./phase-03-knowledge-base-ingestion.md) | File & URL ingestion, SSRF guard, extract/clean/chunk/embed worker, Qdrant `knowledge_chunks`, KB UI | Phase 1 |
| **4** | [phase-04-product-catalog-embeddings.md](./phase-04-product-catalog-embeddings.md) | Products, Services & Categories CRUD, pricing types, `product_vectors` & `service_vectors` sync, live MongoDB lookup, UI | Phase 1 |
| **5** | [phase-05-ai-agent-guardrails-chat.md](./phase-05-ai-agent-guardrails-chat.md) | Gemini + LangChain/LangGraph agent, Product/Service/KB tools, guardrails & prompt-injection defense, Internal RAG Chat UI | Phases 3, 4 |
| **6** | [phase-06-integrations-embed-widget.md](./phase-06-integrations-embed-widget.md) | Hashed API Keys, domain allowlist, Public Chat API, `public/agent.js`, React/Vue/Angular wrappers, Integrations UI | Phase 5 |
| **7** | [phase-07-commerce-crm-exports.md](./phase-07-commerce-crm-exports.md) | Guided product/service order state machine, idempotency, Orders & Customers CRM pages, bounded pagination, CSV/JSON exports | Phases 4, 5 |
| **8** | [phase-08-webhooks-delivery-retry.md](./phase-08-webhooks-delivery-retry.md) | Webhook CRUD, HMAC signing, `order.webhook` worker, delivery logs, retry rules, test & manual retry UI | Phase 7 |
| **9** | [phase-09-support-module.md](./phase-09-support-module.md) | Support tickets, status/priority workflow, Agent ticket tools, Support list & detail conversation UI | Phases 5, 7 |
| **10** | [phase-10-e2e-verification-docker.md](./phase-10-e2e-verification-docker.md) | Full 30-item Definition of Done, security & edge-case audit, `docker compose up --build`, final `clean-code-guard` | All |

---

## Global Engineering & Clean Code Standards

Every phase **must** pass these rules before moving to the next phase:

### 1. Clean Code Guard (`clean-code-guard`)
- **Intent-revealing names**: No generic `data`, `result`, `item`, `temp`, `helper`, `manager`, `utils`, or unqualified `handle_*` / `process_*`.
- **Small single-purpose functions**: Target **≤ 20 lines**, one level of abstraction, **≤ 4 parameters** (use a typed DTO/config object for more). No boolean flag parameters (split into two functions).
- **Command-Query Separation (CQS)**: Functions either return a value (query) or perform a side effect (command), never both.
- **Complexity ceiling**: Cyclomatic complexity **≤ 10**, nesting depth **≤ 5** (use early returns).
- **SOLID & DRY/KISS/YAGNI**:
  - One actor/responsibility per service module.
  - Extend via registries/maps, not growing `if/elif/switch` chains.
  - Abstractions live with the consumer, not the implementation.
  - No speculative flags, toggles, or unused interfaces without a present-day caller.
- **Comments**: Explain *why*, never *what*. Delete commented-out code and step-number scaffolding.
- **Error & Contract Discipline**:
  - Never swallow errors with broad `catch` blocks returning `null`/`{ ok: true }`.
  - No hardcoded mock/fixture returns in production code.
  - Verify every third-party import against `package.json` before using it.

### 2. Design System & Stack Rules (`AGENTS.md` + `boardui`)
- **UI**: Reuse `@/components/base/*` and `@/components/application/*` first. Style exclusively with BoardUI semantic tokens and composite typography utilities; merge classes with `cx()` from `@/utils/cx`; icons from `@remixicon/react`; logical RTL/LTR styles (`ms`/`me`, `ps`/`pe`).
- **Client Stack**: `axios` for HTTP, `react-hook-form` + `zod` for forms, `@tanstack/react-query` for server state, `zustand` for client UI state, `sonner` for toasts, `motion/react` for animations, `next-intl` for i18n.
- **Security**: Always scope every DB/vector query by `workspaceId`; never expose server secrets (`GEMINI_API_KEY`, raw API keys, webhook secrets) to the browser.
