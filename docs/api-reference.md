# API Reference

All internal dashboard routes live under `/api/*` and scope queries to the active workspace. Public widget and payment routes live under `/api/public/*` and `/pay/*`.

---

## Health & Workspace

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Checks MongoDB, Redis, and Qdrant connectivity |
| `GET` | `/api/workspace` | Returns the active workspace summary & dashboard counts |
| `PATCH` | `/api/workspace` | Updates workspace settings |

---

## Knowledge Base (`sources`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/sources` | Lists knowledge base sources with pagination & status filter |
| `POST` | `/api/sources/upload` | Uploads a file (`.pdf`, `.docx`, `.txt`, `.md`, `.html`), deduplicates by SHA-256 `fileHash`, and enqueues `source.process` |
| `POST` | `/api/sources/url` | Validates an HTTP/HTTPS URL and enqueues `source.process` |
| `GET` | `/api/sources/:id` | Gets a single source and its latest processing job |
| `DELETE` | `/api/sources/:id` | Soft-deletes source and enqueues `source.delete_vectors` |
| `POST` | `/api/sources/:id/reprocess` | Re-enqueues `source.process` for an existing source |

---

## Catalog (`categories`, `products`, `services`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/api/categories` | List or create catalog categories |
| `PATCH` / `DELETE` | `/api/categories/:id` | Update or delete a category |
| `GET` / `POST` | `/api/products` | List or create products (enqueues `product.embed`) |
| `GET` / `PATCH` / `DELETE` | `/api/products/:id` | Get, update, or delete a product |
| `POST` | `/api/products/extract` | Extracts preview rows from CSV/PDF; returns `alreadyProcessed: true` if SHA-256 hash exists in `processed_files` |
| `POST` | `/api/products/import` | Imports selected products and records `fileHash` in `processed_files` |
| `GET` / `POST` | `/api/services` | List or create services (enqueues `service.embed`) |
| `GET` / `PATCH` / `DELETE` | `/api/services/:id` | Get, update, or delete a service |
| `POST` | `/api/services/extract` | Extracts preview rows from CSV/PDF |
| `POST` | `/api/services/import` | Imports selected services |

---

## Chat & Public Widget

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/api/chat/sessions` | List sessions (`?includeArchived=true\|false`) or create a new session |
| `GET` | `/api/chat/sessions/:id` | Get session details and ordered message transcript |
| `POST` | `/api/chat/sessions/:id/archive` | Archive or unarchive a session (`{ archived?: boolean }`) |
| `POST` | `/api/chat` | Send an internal dashboard chat message through LangGraph |
| `POST` | `/api/public/chat/session` | Initialize a public widget session (`x-api-key` + origin check + rate limit) |
| `POST` | `/api/public/chat/message` | Send a widget message through LangGraph (blocks `DISABLED` & `ARCHIVED` sessions) |
| `POST` | `/api/public/chat/session/archive` | Archive a widget session (`{ sessionId }`, `x-api-key` + CORS) |

---

## Orders, Payments & Customers

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/orders` | List orders with status/payment filters |
| `GET` | `/api/orders/:id` | Get full order details, items, and customer snapshot |
| `PATCH` | `/api/orders/:id/status` | Update order fulfillment status (enqueues `order.status_changed` webhook) |
| `POST` | `/api/orders/:id/payment-link` | Issue a signed `/pay/:orderNumber?token=...` URL |
| `POST` | `/api/orders/:id/mark-paid` | Mark an order `PAID` directly as operator |
| `GET` | `/api/orders/export` | Export orders as CSV or sanitized JSON |
| `GET` | `/pay/:orderNumber?token=...` | Public payment page that verifies the HMAC token and marks the order `PAID` directly |
| `POST` | `/api/public/payments/callback` | Public signed payment callback (`PAID` \| `FAILED`) |
| `GET` | `/api/customers` | List customers with search & pagination |
| `GET` | `/api/customers/:id` | Get customer profile and order history |
| `GET` | `/api/customers/export` | Export customers as CSV or sanitized JSON |

---

## Support Tickets

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/api/support/tickets` | List or create support tickets |
| `GET` / `PATCH` | `/api/support/tickets/:id` | View or update ticket status/priority |
| `POST` | `/api/support/tickets/:id/messages` | Add a public reply or internal note |
| `POST` | `/api/support/tickets/:id/close` | Close a support ticket |

---

## Integrations (API Keys & Webhooks)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/api/integrations/api-keys` | List or create `zb_pub_*` public widget API keys |
| `GET` | `/api/integrations/api-keys/:id/embed-code` | Get copy-ready JS/React/Vue/Angular widget embed snippets |
| `GET` / `POST` | `/api/webhooks` | List or register outbound webhooks |
| `PATCH` / `DELETE` | `/api/webhooks/:id` | Update or delete a webhook |
| `POST` | `/api/webhooks/:id/test` | Send a signed test webhook event |
| `GET` | `/api/webhooks/:id/deliveries` | List delivery logs for a webhook |
| `POST` | `/api/webhook-deliveries/:id/retry` | Retry a failed webhook delivery |
