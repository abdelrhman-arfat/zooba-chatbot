# Phase 10: End-to-End Verification, Security Audit & Docker Compose

## 1. Goal & Scope
- **Requirements Covered**: Sections **23 (Docker Compose), 24 (Basic security requirements), 25 (General edge cases), 26 (30-item Definition of Done)**.
- **Deliverable**: Full-stack verification running under `docker compose up --build`, complete security & workspace-isolation audit, final `clean-code-guard` review pass across all modules, and all 30 Definition-of-Done items verified.

---

## 2. Verification & Audit Execution Flow

```mermaid
flowchart LR
    Build[docker compose up --build] --> Health[GET /api/health -> 200]
    Health --> Lint[npm run lint & tsc --noEmit]
    Lint --> Tests[Run Unit & Integration Tests]
    Tests --> Sec[Security & Isolation Audit]
    Sec --> Guard[clean-code-guard Final Pass]
    Guard --> DoD[30-Item PoC Definition of Done]
```

---

## 3. Comprehensive Verification Checklist

> Run `./scripts/run.sh` to start the Docker Compose stack directly, or `./scripts/verify-e2e.sh` to run the full static, security, Docker, and live E2E smoke suite in one command.

### 3.1 Docker Compose & Build
- [x] `docker compose up --build` starts `app`, `worker`, `mongodb`, `redis`, `qdrant` cleanly from a fresh volume.
- [x] `GET /api/health` returns `200` with MongoDB, Redis, and Qdrant healthy.
- [x] `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors.

### 3.2 Security & Isolation Audit (Section 24)
- [ ] Every MongoDB query and Qdrant vector filter includes `workspaceId`.
- [ ] `GEMINI_API_KEY`, raw API keys, and webhook secrets never appear in `NEXT_PUBLIC_*`, browser bundles, API responses, or logs.
- [ ] Public embed endpoints (`/api/public/chat/*`) enforce API key hash, active status, domain allowlist, and rate limiting.
- [ ] URL ingestion & webhook endpoints enforce HTTP/HTTPS and block private/localhost IPs in production.
- [ ] Order creation enforces idempotency keys and server-side price calculation.

### 3.3 Clean Code Guard Final Pass (`clean-code-guard`)
- [ ] Imperatives 1–23 checked across `lib/`, `worker/`, `app/api/`, `components/modules/`:
  - Functions ≤ 20 lines, parameters ≤ 4, cyclomatic complexity ≤ 10, nesting ≤ 5.
  - Zero unused imports, dead branches, commented-out code, or speculative flags.
  - Zero broad `catch` blocks returning fake `{ ok: true }` or mock fixture data.
  - Consistent BoardUI semantic tokens, `cx()`, `@remixicon/react`, and logical RTL/LTR styles.

### 3.4 30-Item Definition of Done Smoke Test (Section 26)
1. **Workspace**: Default `My Workspace` opens automatically on `/dashboard` without SaaS/billing UI or Google Auth gate.
2. **Knowledge Base**: Upload PDF/TXT + add single-page URL → `QUEUED → PROCESSING → READY` → Qdrant `knowledge_chunks` populated → `Reprocess` & `Delete` work.
3. **Internal RAG Chat**: Ask KB question → cited answer with source name, page number, and URL.
4. **Products & Services**: Create product with category & variants + offered service (e.g. clothing printing or contracting service) → natural language search returns live MongoDB pricing & requirements; service quote/booking flows work.
5. **Embeddable Chatbot**: Create domain-restricted API key → copy JS/React/Vue/Angular snippet → run widget on external HTML page → verify out-of-scope refusal.
6. **Orders & CRM**: Complete guided order with explicit confirmation → inspect `/orders` & `/customers` (paginated) → export UTF-8 CSV for both.
7. **Webhooks**: Configure webhook → inspect `order.created` payload & `DELIVERED` status → test retry on `500` and manual retry.
8. **Support**: Create ticket via chatbot → view & update status in `/support/[id]` (with separated internal note) → query ticket status via chatbot.
