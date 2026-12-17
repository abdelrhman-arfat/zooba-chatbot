# Phase 6: API Keys, Domain Allowlist & Embeddable Chatbot

## 1. Goal & Scope
- **Requirements Covered**: Sections **10 (API Keys and Integrations), 11 (Embeddable chatbot), 21 (API Keys & Public Chat endpoints), 24 (Security), 25 (Revoked key / Unapproved domain)**.
- **Deliverable**: Domain-restricted API Keys (SHA-256 hashed in MongoDB, raw key shown once at creation), domain allowlist & normalization, Redis rate limiter, public embed chat APIs (`/api/public/chat/session`, `/api/public/chat/message`), standalone JS widget (`public/agent.js`), copy-ready React/Vue/Angular wrappers, and Integrations UI.

---

## 2. Public Embed Authentication & Chat Flow

```mermaid
sequenceDiagram
    participant Site as External Website (agent.js)
    participant API as Public Chat API
    participant Sec as Auth & Origin Guard
    participant RL as Redis Rate Limiter
    participant Agent as LangGraph Agent

    Site->>API: POST /api/public/chat/session (x-api-key, Origin/Referer)
    API->>Sec: verifyApiKeyHash -> checkActive -> validateOrigin
    Sec-->>API: 401/403 if invalid, revoked, or unapproved domain
    API->>RL: checkRateLimit(keyId, sessionId)
    RL-->>API: 429 if exceeded
    API-->>Site: 201 { sessionId, welcomeMessage }
    Site->>API: POST /api/public/chat/message (x-api-key, sessionId, message)
    API->>Sec: Re-validate key + origin + session workspaceId
    API->>Agent: runAgentTurn(workspaceId, sessionId, message)
    Agent-->>Site: 200 { reply, sources?, state }
```

---

## 3. Folder Structure & File Ownership

```text
lib/security/
├── api-key.ts                          # generatePublicApiKey(), hashApiKey(), isMatchingApiKeyHash()
├── domain-allowlist.ts                 # normalizeDomain(), isOriginAllowed(origin, allowedDomains)
└── rate-limit.ts                       # enforcePublicRateLimit(keyId, sessionId) via Redis
lib/services/
└── api-key.service.ts                  # createApiKey, listApiKeys, revokeApiKey, generateEmbedSnippets
app/api/integrations/api-keys/
├── route.ts                            # GET, POST /api/integrations/api-keys
└── [id]/
    ├── revoke/route.ts                 # POST /api/integrations/api-keys/:id/revoke
    └── embed-code/route.ts             # GET /api/integrations/api-keys/:id/embed-code
app/api/public/chat/
├── session/route.ts                    # POST /api/public/chat/session
└── message/route.ts                    # POST /api/public/chat/message
embed/
├── widget/
│   └── agent-widget.ts                 # Standalone widget (reads data-api-key, data-position, lazy-loads UI)
└── wrappers/
    ├── react-snippet.tsx               # <AIChatbot apiKey="PUBLIC_KEY" />
    ├── vue-snippet.ts                  # Vue 3 composable/component snippet
    └── angular-snippet.ts              # Angular component snippet
public/agent.js                         # Compiled standalone widget script
app/(app)/integrations/page.tsx
components/modules/integrations/
├── api-keys-table.tsx                  # Name, allowed domains, createdAt, lastUsedAt, status, actions
├── create-api-key-dialog.tsx           # Form + one-time raw key copy warning
└── embed-code-modal.tsx                # Tabs: JavaScript | React | Vue | Angular
```

---

## 4. Detailed Design & Edge Cases

### 4.1 API Key Security (Section 10.3)
- Raw key format: `zb_pub_<32-byte-hex>`.
- Only `keyHash` (SHA-256) and `keyPrefix` (first 12 chars for display) are stored in `api_keys`.
- `createApiKey()` returns `rawKey` **once** in the `POST` response; subsequent `GET` calls never return it.
- Duplicate key names within the same workspace are rejected with `409 Conflict`.

### 4.2 Domain Allowlist Edge Cases (Section 10.4)
- Strip protocol (`https://`), path (`/shop`), and lowercase when normalizing user-entered domains.
- Reject malformed hostnames on creation.
- Support explicit `www.` vs non-`www` matching (or documented exact-host match).
- Allow `localhost` / `127.0.0.1` during local development (`NODE_ENV !== "production"` or explicitly allowlisted).
- Validate `Origin` (fallback `Referer`) on **every** `/api/public/chat/*` request; update `lastUsedAt` asynchronously.

### 4.3 Widget Behavior (Section 11.4)
- Floating launcher button (`bottom-right` or `bottom-left`), lazy-initialized on first click or load, welcome message, loading indicator, network error retry banner, session persistence in `sessionStorage`.
- Never embeds any server secret (`GEMINI_API_KEY`, DB URI, etc.).

---

## 5. Clean Code Guard & Verification
- [ ] Unit tests for `normalizeDomain()` and `isOriginAllowed()` covering protocol/path stripping, `www` mismatch, `localhost`, and invalid domains.
- [ ] `authenticatePublicRequest` uses flat early returns (nesting ≤ 3).
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Create API key, embed `agent.js` in a standalone HTML page on `localhost`, chat with bot, revoke key, verify `401` on next message.
