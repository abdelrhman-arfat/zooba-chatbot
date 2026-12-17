# Phase 8: Webhooks, Delivery History & Retry Worker

## 1. Goal & Scope
- **Requirements Covered**: Sections **18 (Webhooks), 21 (Webhooks API), 24 (Validate webhook URLs & redact secrets), 25 (Webhook failure after order creation)**.
- **Deliverable**: Webhook configuration CRUD, HMAC-SHA256 payload signing with `eventId`, asynchronous `order.webhook` BullMQ worker, full delivery attempt logging (`PENDING` → `SENDING` → `DELIVERED` | `FAILED` | `RETRYING` | `DISABLED`), smart retry rules (network/5xx only), test webhook & manual retry UI.

---

## 2. Webhook Execution & Retry Flow

```mermaid
flowchart TD
    Order[Order Created or Paid] --> Enq[Enqueue order.webhook job]
    Order --> Success[Order remains valid regardless of webhook]
    Enq --> Worker[Worker: load webhook + create webhook_delivery SENDING]
    Worker --> Enabled{Webhook enabled?}
    Enabled -->|No| Disabled[Mark delivery DISABLED]
    Enabled -->|Yes| Sign[Sign JSON payload with HMAC-SHA256 + eventId]
    Sign --> Post[HTTP POST - 5s timeout, redirect: error]
    Post -->|2xx| Delivered[Mark DELIVERED + store status & preview]
    Post -->|4xx| Failed4xx[Mark FAILED - NO retry on permanent 4xx]
    Post -->|5xx or Network/Timeout| Retry{Attempts < max?}
    Retry -->|Yes| Retrying[Mark RETRYING + set nextRetryAt + backoff]
    Retry -->|No| Failed5xx[Mark FAILED + store error]
```

---

## 3. Folder Structure & File Ownership

```text
lib/security/
├── webhook-signer.ts                   # signWebhookPayload(secret, timestamp, body) -> X-Zooba-Signature
└── redact.ts                           # redactSensitiveHeaders(headers), truncatePreview(body, 2048)
lib/services/
└── webhook.service.ts                  # createWebhook, updateWebhook, deleteWebhook, dispatchEvent, testWebhook, retryDelivery
worker/processors/
└── order-webhook.ts                    # BullMQ processor executing HTTP delivery & updating delivery record
app/api/webhooks/
├── route.ts                            # GET, POST /api/webhooks
└── [id]/
    ├── route.ts                        # PATCH, DELETE /api/webhooks/:id
    ├── test/route.ts                   # POST /api/webhooks/:id/test
    └── deliveries/route.ts             # GET /api/webhooks/:id/deliveries
app/api/webhook-deliveries/[id]/
├── route.ts                            # GET /api/webhook-deliveries/:id
└── retry/route.ts                      # POST /api/webhook-deliveries/:id/retry
components/modules/webhooks/
├── webhooks-panel.tsx                  # Config list (name, URL, events, status, secret status, counts)
├── webhook-form-dialog.tsx             # Validate URL via ssrf-guard, select events
└── delivery-details-drawer.tsx         # Payload, responseStatus, responseBodyPreview, attempt, retry button
```

---

## 4. Detailed Design & Implementation Instructions

### 4.1 Supported Events & Payload (Sections 18.2–18.3)
- Primary PoC event: `order.created`.
- Additional events: `order.paid`, `order.status_changed`, `support.ticket.created`, `support.ticket.status_changed`.
- Payload format:
```json
{
  "event": "order.created",
  "eventId": "evt_123",
  "createdAt": "2026-12-17T04:00:00Z",
  "workspaceId": "workspace_123",
  "order": {
    "id": "order_123",
    "orderNumber": "ORD-1001",
    "status": "CONFIRMED",
    "paymentStatus": "UNPAID",
    "total": 50,
    "currency": "USD",
    "items": [],
    "customer": {},
    "shippingAddress": {}
  }
}
```

### 4.2 Delivery & Security Rules (Sections 18.4, 18.7, 18.8)
1. **URL validation**: Validate with `validateExternalUrl()` from `ssrf-guard.ts` on create/update and before sending.
2. **Redirect loops**: `fetch(url, { method: "POST", redirect: "error", signal: AbortSignal.timeout(5000) })`.
3. **Secret & header redaction**: Never store `Authorization` or raw signing secrets in `webhook_deliveries.requestHeadersSummary`.
4. **Large response body**: `truncatePreview(text, 2048)` caps stored `responseBodyPreview` at 2 KB.
5. **4xx vs 5xx**: Permanent `4xx` responses mark `FAILED` immediately without wasting retries; `5xx` and network/timeout errors retry with exponential backoff.

---

## 5. Clean Code Guard & Verification
- [ ] Pure unit tests for `signWebhookPayload`, `shouldRetryWebhookStatus` (400/404 → false, 500/503 → true), and `redactSensitiveHeaders`.
- [ ] Order creation & payment confirmation never fail or roll back if webhook delivery fails.
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Configure webhook, trigger `Test Webhook`, order creation (`order.created`), and payment (`order.paid`), inspect `DELIVERED` log; test `500` endpoint (retries) and `400` endpoint (immediate `FAILED`), then test manual `Retry`.
