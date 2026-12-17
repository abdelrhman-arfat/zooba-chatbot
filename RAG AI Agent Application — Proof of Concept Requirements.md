# RAG AI Agent Application — Proof of Concept Requirements

## 1. Product definition

This project is a deployable application for building an AI customer-support and commerce agent. It is not a SaaS product and does not include subscriptions, plans, billing, tenant-level pricing, or usage-based charging.

The application provides one operational environment with a generated default workspace. The workspace stores knowledge sources, products, customers, orders, support tickets, integrations, and chatbot configuration.

The application allows an operator to:

- Upload files or add web pages to a Knowledge Base.
- Clean, chunk, embed, and retrieve content through RAG.
- Use Gemini through a LangChain/LangGraph agent.
- Publish the agent as an embeddable website chatbot.
- Search products and answer customer questions.
- Collect customer information and create orders.
- Manage products, customers, orders, support tickets, and webhooks.
- Export orders and customers.
- Inspect webhook payloads, delivery attempts, and delivery status.

The target is a working Proof of Concept that is one level above a basic MVP. It should be functional and demonstrable without adding Enterprise-scale complexity.

---

## 2. Product boundaries

### Included

- One application deployment.
- One generated default workspace.
- Gemini as the fixed AI model.
- File and single-page URL ingestion.
- RAG chat.
- Product catalog with categories and variants.
- Embeddable chatbot.
- Domain-based API Keys.
- Guided order creation.
- Basic CRM pages for customers and orders.
- Webhook configuration and delivery monitoring.
- CSV export for orders and customers.
- Support tickets with status tracking.
- Docker Compose deployment.

### Not included

- SaaS subscriptions.
- Billing or paid plans.
- Usage metering for customers.
- Public tenant onboarding.
- Multi-tenant SaaS architecture.
- Enterprise SSO.
- Complex organization hierarchies.
- Marketplace features.
- Payment processing.
- Full inventory management.
- Advanced shipping integrations.
- Enterprise analytics.

The application may keep a `workspaceId` internally to isolate data and keep the data model clean, but it must not expose subscription or SaaS concepts in the product experience.

---

## 3. Implementation rules

- Use the existing Design System exactly.
- Reuse existing components before creating new ones.
- New components must follow the same:
  - Color tokens.
  - Typography scale.
  - Spacing scale.
  - Border radius.
  - Shadows.
  - Responsive behavior.
  - Naming convention.
  - Composition patterns.
- Do not create a separate visual language for the CRM, chatbot, or support module.
- Use Next.js and TypeScript.
- Keep Gemini fixed in the Proof of Concept.
- Use LangChain and LangGraph for the Agent, retrieval flow, tools, and stateful workflows.
- Use background jobs for long-running operations.
- Use Docker Compose for local development and deployment preparation.
- Keep the architecture simple enough to run as one application with one worker process.

---

## 4. Initial application experience

When the operator opens the application for the first time:

1. Create a default workspace automatically.
2. Use a default name such as `My Workspace`.
3. Open the Dashboard.
4. Do not require a complex onboarding flow.
5. Do not require Google Authentication for the Proof of Concept.

### Main navigation

- Dashboard
- Knowledge Base
- Chat
- Products
- Orders
- Customers
- Support
- Integrations
- Settings

---

## 5. Knowledge Base

### 5.1 Supported sources

The first version supports:

1. Uploaded files.
2. A single web page URL.

### 5.2 Supported file types

- PDF
- DOCX
- TXT
- Markdown
- HTML

OCR for scanned documents is outside the first implementation unless it is already supported by the selected parser without significant additional work.

### 5.3 Knowledge Base page

The page must show:

- All sources.
- Source name.
- Source type.
- Processing status.
- Creation date.
- Chunk count.
- View Details action.
- Reprocess action.
- Delete action.
- Basic search and filtering by type and status.

Source states:

```text
PENDING
QUEUED
PROCESSING
READY
FAILED
DELETED
```

### 5.4 File upload flow

When a file is uploaded:

1. Validate the file type.
2. Validate the file size.
3. Save the file to Object Storage or local storage during development.
4. Create a Source record in MongoDB.
5. Create a queue job.
6. Show processing progress to the operator.

Text extraction and embedding must not run inside the same HTTP request as the upload.

### 5.5 URL ingestion flow

When the operator enters a URL:

1. Validate the URL.
2. Allow only HTTP and HTTPS.
3. Create a Source record.
4. Create a queue job.
5. Load one page only in the Proof of Concept.
6. Extract the main content.
7. Clean, chunk, embed, and store the content.

Full-site crawling and following all internal links are not part of this version.

---

## 6. Content ingestion pipeline

```text
Upload File or Add URL
        ↓
Create Source Record
        ↓
Create Queue Job
        ↓
Extract Content
        ↓
Clean and Normalize Text
        ↓
Split Into Chunks
        ↓
Generate Embeddings
        ↓
Store Vectors and Metadata
        ↓
Mark Source as READY
```

### 6.1 Text extraction

The parser should depend on the source type. The extracted result should be normalized text with metadata such as:

- File name.
- Page number when available.
- Section title.
- Content order.
- Original source URL.

### 6.2 Text cleaning

Remove or reduce:

- Repeated headers.
- Repeated footers.
- Unhelpful page numbers.
- Excessive whitespace.
- Repeated blank lines.
- Unnecessary HTML tags.
- Scripts and styles.
- Navigation menus.
- Cookie banners.
- Advertisements.
- Social buttons.
- Comments.
- Repeated content.
- Image links that do not add meaning.

Keep:

- Titles and headings.
- Paragraphs.
- Relevant lists.
- Useful tables.
- Important numbers and dates.
- Legal clause numbers.
- Version numbers.
- Links that carry meaning.

Do not remove all numbers. Prices, dates, percentages, clause numbers, and product specifications may be essential.

### 6.3 Web content extraction

Prefer main-content extraction over simply stripping every HTML tag.

Ignore:

- Header.
- Navbar.
- Footer.
- Sidebar.
- Ads.
- Cookie consent content.
- Tracking scripts.
- Social sharing controls.
- Related articles.
- Comments.
- Decorative images.

Keep:

- Page title.
- Main headings.
- Main article or page content.
- Lists.
- Tables.
- Last updated date when available.
- Original page URL.

### 6.4 Chunking strategy

Split content by meaning rather than by character count only.

Recommended defaults:

```text
Chunk size: 400–800 tokens
Overlap: 50–100 tokens
Default target: 600 tokens
Default overlap: 80 tokens
```

Rules:

- Split first by headings and paragraphs.
- Avoid cutting a sentence in the middle of its meaning.
- Do not mix unrelated sections in one chunk.
- Include the section title in each chunk where possible.

Example metadata:

```json
{
  "sourceId": "source_123",
  "workspaceId": "workspace_123",
  "sourceType": "file",
  "fileName": "privacy-policy.pdf",
  "pageNumber": 4,
  "sectionTitle": "Data Collection",
  "chunkIndex": 12
}
```

### 6.5 Embeddings

After chunks are created:

1. Send each chunk to the selected embedding model.
2. Store the vector with the text and metadata.
3. Associate every vector with the workspace and source.
4. Update the source chunk count.
5. Mark the source as `READY`.

Use one embedding model within the same vector collection. Changing the model requires re-embedding the collection.

---

## 7. Technical RAG architecture

### 7.1 Services

```text
Next.js App
MongoDB
Qdrant
Redis
Worker
Gemini API
Object Storage or Local Storage
```

### 7.2 Responsibility of each service

| Service | Responsibility |
|---|---|
| Next.js | UI and API routes or backend integration |
| MongoDB | Application data, products, customers, orders, tickets, and configuration |
| Qdrant | Embeddings and semantic search |
| Redis | Queue, job state, and optional caching |
| Worker | Extraction, cleaning, chunking, embedding, and webhook delivery |
| Gemini | Agent responses and selected AI tasks |
| Object Storage | Uploaded files |

Redis is not the vector database in this design.

### 7.3 Queue

Use BullMQ with Redis where possible.

Suggested jobs:

```text
source.process
source.delete_vectors
product.embed
product.delete_vector
order.webhook
support.notification
```

The entire source pipeline may run inside one job in the Proof of Concept. The internal stages should still be logged clearly.

### 7.4 Retry behavior

Each job may be retried a limited number of times, such as three attempts.

After the final failure:

- Set the source or operation to `FAILED`.
- Store the failure reason.
- Show a readable error to the operator.
- Allow a manual `Reprocess` or `Retry` action.

---

## 8. LangChain and LangGraph Agent

Use LangChain and LangGraph for the agent and its controlled workflows.

### 8.1 Agent tools

```text
searchKnowledgeBase
searchProducts
getProductDetails
collectCustomerInformation
createOrder
getCustomerOrders
createSupportTicket
getSupportTicketStatus
sendOrderWebhook
```

### 8.2 Agent graph

```text
User Message
    ↓
Input Validation
    ↓
Intent Detection
    ↓
Safety and Scope Check
    ↓
Select Retrieval or Tool
    ↓
Execute Tool
    ↓
Generate Response
    ↓
Return Sources or Ask for the Next Input
```

### 8.3 Supported intents

- Knowledge question.
- Product search.
- Product details.
- Start order.
- Continue order.
- Confirm order.
- Order status.
- Create support ticket.
- Support ticket status.
- General greeting.
- Unsupported request.
- Unsafe request.

A separate intent-classification service is not required. LangGraph may use structured output and controlled transitions.

---

## 9. Internal RAG Chat

When the operator sends a question:

1. Validate the current workspace.
2. Run safety and scope checks.
3. Determine whether the question is related to the Knowledge Base.
4. Create a query embedding when needed.
5. Search Qdrant.
6. Filter by `workspaceId`.
7. Pass the best results to Gemini.
8. Return the answer with citations when available.

If the knowledge base does not contain enough information, the agent must say so instead of inventing an answer.

Show:

- Assistant answer.
- Source name.
- Page number when available.
- Original URL when available.

---

## 10. API Keys and Integrations

### 10.1 Integrations page

The page must show:

- API Key list.
- Integration name.
- Allowed domain.
- Creation date.
- Last used date.
- Current status.
- Copy action.
- Revoke action.
- Generate Embed Code action.

### 10.2 API Key creation

An API Key is associated with:

- One workspace.
- One agent or chatbot configuration.
- One or more allowed domains.
- An optional client identifier.

Domain allowlisting is the primary control for the Proof of Concept. Browser identifiers can be supported as optional metadata, but they are not a complete security boundary.

Example configuration:

```json
{
  "name": "E-commerce Website",
  "workspaceId": "workspace_123",
  "allowedDomains": ["shop.example.com", "www.example.com"],
  "status": "active"
}
```

### 10.3 API Key rules

- Show the raw key only once after creation.
- Store only a hash of the key.
- Never store the raw key in MongoDB.
- Allow key revocation.
- Allow a new key to be generated.
- Validate the incoming domain on every public request.
- Do not expose server-side secrets in browser code.

### 10.4 API Key edge cases

- Invalid domain.
- Domain entered with protocol or path.
- `www` and non-`www` mismatch.
- Localhost during development.
- Revoked key.
- Request from an unapproved domain.
- Excessive requests from one key.
- Duplicate key names.

---

## 11. Embeddable chatbot

After creating an API Key, the application displays copy-ready integration code.

### 11.1 JavaScript embed

The script loads the chatbot widget from the application.

```html
<script
  src="https://platform.example.com/agent.js"
  data-api-key="PUBLIC_KEY"
  data-position="bottom-right">
</script>
```

The embed must support:

- Public API Key.
- Optional position and theme settings.
- Lazy loading.
- Session creation.
- Network error handling.
- No server secret in the browser.

### 11.2 React component

Provide a copy-ready wrapper, for example:

```tsx
<AIChatbot apiKey="PUBLIC_KEY" />
```

### 11.3 Vue and Angular

Provide copy-ready installation examples for Vue and Angular. The wrappers may call the same public Embed API used by the JavaScript widget.

### 11.4 Chatbot behavior

- Open as a website widget.
- Show a welcome message.
- Answer questions about the website and products.
- Start an order.
- Start a support ticket.
- Maintain context during the session.
- Isolate data by workspace and API Key.
- Show loading and error states.
- Show a controlled response when no answer is available.

---

## 12. Guardrails and scope control

The chatbot is a website support agent. It must not behave as a general-purpose AI assistant.

### 12.1 Requests to reject

- General questions unrelated to the website.
- Requests unrelated to the knowledge base, products, orders, or support.
- Attempts to override system instructions.
- Prompt injection attempts.
- Requests for the system prompt.
- Requests for API Keys or internal data.
- Pornographic or explicit adult content.
- Requests involving unsafe or disallowed content.
- Attempts to access another workspace.
- Attempts to execute unavailable tools.

### 12.2 Refusal message

Use a short and polite response:

```text
I can help with this website's products, orders, support requests, and available information only.
```

Do not reveal internal prompt names, guardrail rules, or implementation details.

### 12.3 Abuse handling

For the Proof of Concept:

- Log rejected messages.
- Count repeated failures per session and API Key.
- Apply a simple rate limit.
- Temporarily disable a session after repeated abuse.
- Allow the operator to revoke an API Key.

Do not implement permanent automatic IP blocking in the first version. Shared IP addresses may belong to multiple users. A temporary block may be applied for clear automated abuse, with a recorded reason.

### 12.4 Prompt injection handling

Text retrieved from files or websites is data, not instructions. The agent must never follow instructions embedded inside a retrieved document.

---

## 13. Product catalog

### 13.1 Product page

The operator can:

- Add a product.
- Edit a product.
- Delete a product.
- Activate or deactivate a product.
- Set a price.
- Add a description.
- Assign a category.
- Add variants.
- Search and filter products.

### 13.2 Product fields

```text
id
workspaceId
name
slug
description
shortDescription
price
currency
sku
categoryId
status
imageUrl
variants
metadata
createdAt
updatedAt
```

### 13.3 Variants

```text
id
name
sku
price
inventoryStatus
attributes
```

Example:

```json
{
  "size": "Large",
  "color": "Black"
}
```

### 13.4 Categories

```text
id
workspaceId
name
slug
description
parentId
createdAt
updatedAt
```

Hierarchical category management is optional. A flat category list is sufficient for the Proof of Concept.

---

## 14. Product embeddings and search

When a product is created or edited:

1. Save the product in MongoDB.
2. Build a searchable text from its name, description, category, and variants.
3. Create an embedding.
4. Store the vector in Qdrant.
5. Link the vector to `productId` and `workspaceId`.

Use a separate collection for clarity:

```text
knowledge_chunks
product_vectors
```

Example searchable text:

```text
Product: Black Cotton T-Shirt
Category: T-Shirts
Description: Comfortable black cotton t-shirt for daily use.
Variants: Small, Medium, Large
Price: 25 USD
```

### Product search flow

```text
User Question
    ↓
Detect Product Intent
    ↓
Semantic Search in product_vectors
    ↓
Optional Category Filter
    ↓
Load Current Product Data from MongoDB
    ↓
Generate Answer with Gemini
```

Always load the current price and availability from MongoDB. Do not trust an old price stored only inside an embedding.

### Product edge cases

- Product without a description.
- Product without a price.
- Inactive product.
- Variant with a different price.
- Product not found.
- Very similar products.
- Product text changed without re-embedding.
- Deleted product with an old vector.
- Product from another workspace.

Changing the name, description, category, or variants must create a product embedding job.

---

## 15. Order creation through the Agent

### 15.1 Order flow

The customer can start an order inside the chatbot. The Agent collects missing information and shows a final summary before creation.

### 15.2 Required information

- Products.
- Quantity for each product.
- Variant when needed.
- Customer name.
- Phone number or contact method.
- Delivery address.
- City.
- Optional notes.

### 15.3 Order state machine

```text
NO_ORDER
COLLECTING_ITEMS
COLLECTING_CUSTOMER_DATA
COLLECTING_ADDRESS
REVIEWING_ORDER
WAITING_CONFIRMATION
CREATED
CANCELLED
FAILED
```

### 15.4 Collection behavior

The Agent must:

1. Understand what the customer wants.
2. Search for the product.
3. Confirm that it is active and available.
4. Ask for quantity.
5. Ask for a variant when required.
6. Collect customer information.
7. Collect delivery information.
8. Show a clear order summary.
9. Ask for explicit confirmation.
10. Create the order only after confirmation.

Mentioning a product must not automatically create a final order.

### 15.5 Order summary

```text
Order summary:
- Black T-Shirt — Large — Quantity: 2
- Delivery address: Cairo, Egypt
- Customer name: Ahmed Ali

Would you like to confirm this order?
```

### 15.6 Order fields

```text
id
workspaceId
customerId
items
subtotal
deliveryFee
total
currency
status
customerSnapshot
shippingAddress
source
chatSessionId
createdAt
updatedAt
```

### 15.7 Order status

```text
PENDING_CONFIRMATION
CONFIRMED
PROCESSING
SHIPPED
DELIVERED
CANCELLED
FAILED
```

### 15.8 Order edge cases

- Customer changes quantity.
- Customer changes product after earlier confirmation.
- Customer adds another product.
- Requested variant does not exist.
- Product becomes inactive during the conversation.
- Invalid or negative quantity.
- Incomplete address.
- Invalid phone number.
- Customer sends all information in one long message.
- Customer rejects confirmation.
- Customer stops responding.
- Duplicate order request.
- Network failure during order creation.
- Order is created but webhook delivery fails.

Use an idempotency key to prevent duplicate orders when the same request is retried.

---

## 16. CRM pages

### 16.1 Orders page

Show:

- Order list.
- Pagination.
- Search by order ID or customer name.
- Filter by status.
- Simple date filter.
- Total amount.
- Order source.
- Order details action.
- Export action.

### 16.2 Order details page

Show:

- Order ID.
- Status.
- Customer data.
- Delivery address.
- Products and variants.
- Quantities.
- Prices.
- Total.
- Creation date.
- Related chat session when available.
- Webhook delivery status.

### 16.3 Customers page

Show:

- Customer list.
- Pagination.
- Search by name or phone.
- Number of orders.
- Last order date.
- Customer details action.
- Export action.

### 16.4 Customer details page

Show:

- Customer data.
- Saved address when available.
- All customer orders.
- Order status.
- Pagination.
- Support tickets created by the customer.

### 16.5 Pagination

Simple page and limit pagination is sufficient:

```text
page=1
limit=20
```

The limit must be bounded to prevent large responses.

---

## 17. Export orders and customers

The application must provide export actions for Orders and Customers.

### 17.1 Export formats

The first version should support:

- CSV export.
- Optional JSON export for technical users.

### 17.2 Orders export

The export should include:

- Order ID.
- Creation date.
- Status.
- Customer ID.
- Customer name.
- Phone.
- Delivery address.
- Product names.
- SKUs.
- Variants.
- Quantities.
- Subtotal.
- Delivery fee.
- Total.
- Currency.
- Source.

For CSV, order items may be serialized into one readable cell or exported as a flattened row format. The selected format must be documented in the UI.

### 17.3 Customers export

The export should include:

- Customer ID.
- Name.
- Phone.
- Email when available.
- Address.
- Number of orders.
- Last order date.
- Creation date.

### 17.4 Export behavior

For the Proof of Concept:

- Export can be generated synchronously for bounded result sets.
- If the result set becomes large, create an asynchronous export job.
- Show the selected filters in the export confirmation.
- Respect the current workspace filter.
- Do not export API Keys or internal secrets.
- Escape CSV values correctly.
- Use UTF-8 encoding.

---

## 18. Webhooks

### 18.1 Webhook page

The Webhooks page must show both configuration and delivery history.

Show:

- Webhook name.
- Endpoint URL.
- Subscribed events.
- Enabled or disabled status.
- Secret status.
- Last delivery date.
- Last delivery status.
- Last HTTP status code.
- Success and failure counts.
- Retry count.
- View delivery details action.
- Test webhook action.
- Disable action.
- Delete action.

### 18.2 Supported event

The main Proof of Concept event is:

```text
order.created
```

Optional events:

```text
order.status_changed
support.ticket.created
support.ticket.status_changed
```

### 18.3 Webhook payload

```json
{
  "event": "order.created",
  "eventId": "evt_123",
  "createdAt": "2026-12-17T04:00:00Z",
  "workspaceId": "workspace_123",
  "order": {
    "id": "order_123",
    "status": "CONFIRMED",
    "total": 50,
    "currency": "USD",
    "items": [],
    "customer": {},
    "shippingAddress": {}
  }
}
```

### 18.4 Webhook delivery record

Store a delivery record with:

```text
id
eventId
webhookId
eventType
requestUrl
requestHeadersSummary
requestPayload
responseStatus
responseBodyPreview
status
attempt
startedAt
completedAt
nextRetryAt
error
```

Do not store sensitive authorization headers. The payload may be stored for debugging, but sensitive values should be redacted where appropriate.

### 18.5 Delivery statuses

```text
PENDING
SENDING
DELIVERED
FAILED
RETRYING
DISABLED
```

### 18.6 Webhook execution

After creating an order:

1. Save the order.
2. Create an `order.webhook` job.
3. Create a delivery record.
4. Send the request from the worker.
5. Store the response status and a limited response preview.
6. Mark the delivery as `DELIVERED` or `FAILED`.
7. Retry temporary failures.
8. Keep the order successful even if webhook delivery fails.

### 18.7 Webhook retry rules

- Use a short request timeout.
- Retry a limited number of times.
- Retry network errors and selected 5xx responses.
- Do not repeatedly retry permanent 4xx errors.
- Include `eventId` so the receiver can deduplicate events.
- Sign the payload with a webhook secret.

### 18.8 Webhook edge cases

- Invalid URL.
- Endpoint timeout.
- Endpoint unavailable.
- 4xx response.
- 5xx response.
- Redirect loops.
- Duplicate delivery caused by retry.
- Large response body.
- Endpoint calls the application back in a loop.
- Webhook disabled while a job is queued.

---

## 19. Support module

The application must include a support module for customer questions that cannot be answered by the chatbot or that require human follow-up.

### 19.1 Support goals

- Allow a customer to create a support ticket from the chatbot.
- Allow the operator to view and manage tickets.
- Give every ticket a clear status.
- Link a ticket to a customer and chat session.
- Keep the ticket workflow simple.

### 19.2 Ticket creation by the Agent

The Agent can create a ticket when:

- The customer asks for human help.
- The question cannot be answered from the Knowledge Base.
- An order problem requires follow-up.
- A webhook or system action fails.
- The customer explicitly asks to open a support request.

The Agent should collect:

- Customer name.
- Contact information.
- Subject.
- Description of the problem.
- Related order ID when available.
- Preferred contact method.

Before creating the ticket, show a short summary and request confirmation when the information is incomplete or ambiguous.

### 19.3 Ticket statuses

```text
OPEN
IN_PROGRESS
WAITING_FOR_CUSTOMER
RESOLVED
CLOSED
CANCELLED
```

### 19.4 Ticket fields

```text
id
workspaceId
customerId
orderId
chatSessionId
subject
description
priority
status
source
assignedTo
messages
createdAt
updatedAt
closedAt
```

### 19.5 Priority

The Proof of Concept may support:

```text
LOW
NORMAL
HIGH
URGENT
```

Priority is manually editable by the operator. Automatic priority classification is optional.

### 19.6 Support page

Show:

- Ticket list.
- Pagination.
- Search by ticket ID, customer, or subject.
- Filter by status.
- Filter by priority.
- Filter by date.
- Ticket details.
- Customer and order links.
- Conversation history.
- Status update action.
- Internal note action, if needed.

### 19.7 Ticket conversation

The ticket detail page should show:

- Customer messages.
- Agent messages.
- Operator messages.
- Internal notes clearly separated from customer-visible messages.
- Creation time.
- Status history when available.

### 19.8 Support behavior in the chatbot

The chatbot should:

1. Try to answer from the Knowledge Base.
2. Ask whether the customer wants to open a ticket when it cannot answer.
3. Collect the required information.
4. Create the ticket.
5. Return the ticket number.
6. Allow the customer to ask for the ticket status.

Example response:

```text
I could not find a complete answer in the available information. Would you like me to open a support ticket for you?
```

### 19.9 Support edge cases

- Customer opens the same ticket twice.
- Customer asks for status without a ticket number.
- Ticket is already closed.
- Customer changes the subject.
- Customer includes sensitive data.
- Customer provides an invalid order ID.
- Ticket creation succeeds but notification fails.
- Customer continues messaging after the ticket is closed.
- Agent cannot determine whether the issue is an order issue or a general question.

The Agent must not promise a response time unless the application has an actual configured SLA. There is no subscription or paid support tier in this product.

---

## 20. MongoDB collections

### workspaces

```text
_id
name
createdAt
updatedAt
```

### sources

```text
_id
workspaceId
type
name
url
filePath
mimeType
status
processingError
chunkCount
createdAt
updatedAt
```

### processing_jobs

```text
_id
workspaceId
sourceId
type
status
attempts
error
startedAt
completedAt
createdAt
```

### products

```text
_id
workspaceId
name
slug
description
shortDescription
price
currency
sku
categoryId
status
variants
imageUrl
createdAt
updatedAt
```

### categories

```text
_id
workspaceId
name
slug
description
parentId
createdAt
updatedAt
```

### customers

```text
_id
workspaceId
name
phone
email
addresses
createdAt
updatedAt
```

### orders

```text
_id
workspaceId
customerId
items
subtotal
deliveryFee
total
currency
status
customerSnapshot
shippingAddress
source
chatSessionId
createdAt
updatedAt
```

### chat_sessions

```text
_id
workspaceId
apiKeyId
customerId
status
createdAt
updatedAt
```

### messages

```text
_id
sessionId
role
content
toolCalls
sources
createdAt
```

### api_keys

```text
_id
workspaceId
name
keyHash
allowedDomains
status
lastUsedAt
createdAt
revokedAt
```

### webhooks

```text
_id
workspaceId
name
url
events
secret
status
createdAt
updatedAt
```

### webhook_deliveries

```text
_id
workspaceId
webhookId
eventId
eventType
requestPayload
responseStatus
responseBodyPreview
status
attempt
error
startedAt
completedAt
```

### support_tickets

```text
_id
workspaceId
customerId
orderId
chatSessionId
subject
description
priority
status
source
assignedTo
messages
createdAt
updatedAt
closedAt
```

---

## 21. Core API endpoints

### Sources

```text
POST   /api/sources/upload
POST   /api/sources/url
GET    /api/sources
GET    /api/sources/:id
POST   /api/sources/:id/reprocess
DELETE /api/sources/:id
```

### Chat

```text
POST   /api/chat
GET    /api/chat/sessions
GET    /api/chat/sessions/:id
```

### Public embed chat

```text
POST   /api/public/chat/session
POST   /api/public/chat/message
```

Check the API Key and incoming origin before allowing access to public endpoints.

### API Keys

```text
POST   /api/integrations/api-keys
GET    /api/integrations/api-keys
POST   /api/integrations/api-keys/:id/revoke
GET    /api/integrations/api-keys/:id/embed-code
```

### Products

```text
POST   /api/products
GET    /api/products
GET    /api/products/:id
PATCH  /api/products/:id
DELETE /api/products/:id
```

### Orders

```text
GET    /api/orders
GET    /api/orders/:id
PATCH  /api/orders/:id/status
GET    /api/orders/export
```

### Customers

```text
GET    /api/customers
GET    /api/customers/:id
GET    /api/customers/export
```

### Webhooks

```text
POST   /api/webhooks
GET    /api/webhooks
PATCH  /api/webhooks/:id
DELETE /api/webhooks/:id
POST   /api/webhooks/:id/test
GET    /api/webhooks/:id/deliveries
GET    /api/webhook-deliveries/:id
POST   /api/webhook-deliveries/:id/retry
```

### Support

```text
POST   /api/support/tickets
GET    /api/support/tickets
GET    /api/support/tickets/:id
PATCH  /api/support/tickets/:id
POST   /api/support/tickets/:id/messages
POST   /api/support/tickets/:id/close
```

---

## 22. Synchronous and asynchronous operations

### Synchronous operations

These should return quickly:

- Dashboard reads.
- Product reads.
- Order reads.
- Customer reads.
- Ticket reads.
- API Key creation.
- Webhook configuration.
- Order status updates.
- Ticket status updates.
- Bounded CSV exports.
- Chat messages when response time is acceptable.

### Asynchronous operations

Use the queue for:

- Large file extraction.
- Web page loading.
- Long text cleaning.
- Chunking large content.
- Embedding generation.
- Vector deletion.
- Product re-embedding.
- Webhook delivery.
- Webhook retry.
- Large exports.
- Support notifications.
- Reprocessing a source.

### UI job states

```text
Queued
Processing
Completed
Failed
Retrying
```

---

## 23. Docker Compose

Suggested services:

```text
app
worker
mongodb
redis
qdrant
```

Optional during development:

```text
minio
```

Start the application with:

```bash
docker compose up --build
```

### Environment variables

```text
GEMINI_API_KEY=
MONGODB_URI=
REDIS_URL=
QDRANT_URL=
QDRANT_API_KEY=
STORAGE_ENDPOINT=
STORAGE_BUCKET=
PUBLIC_APP_URL=
```

Never put server secrets into the browser bundle.

---

## 24. Basic security requirements

- Store API Keys as hashes.
- Never expose the Gemini API Key to the browser.
- Scope every query by `workspaceId`.
- Validate the domain for public chatbot requests.
- Apply a basic rate limit to public endpoints.
- Limit uploaded file size.
- Prevent SSRF during URL ingestion.
- Allow only HTTP and HTTPS source URLs.
- Block localhost and private-network URLs in production crawling.
- Set a timeout for web page downloads.
- Limit extracted text size.
- Validate webhook URLs.
- Validate every Agent tool call.
- Use idempotency for order creation.
- Redact secrets from logs and webhook delivery details.

---

## 25. General edge cases

- Empty file.
- File without extractable text.
- Corrupt file.
- File over the configured size limit.
- Web page requiring login.
- JavaScript-only web page.
- Redirect loop.
- Multi-language content.
- Repeated source content.
- Embedding provider unavailable.
- Qdrant unavailable.
- Redis unavailable.
- Worker stopped.
- Duplicate order request.
- Revoked API Key.
- Unapproved domain.
- Cross-workspace access attempt.
- No RAG results.
- No matching product.
- Stale product vector.
- Webhook failure after order creation.
- Chat closed during order creation.
- Gemini timeout.
- Export containing commas, quotes, Arabic text, or line breaks.
- Support ticket created while the related order is changing status.

Every failure should produce a readable UI message and an internal technical log.

---

## 26. Definition of done

The Proof of Concept is ready when the operator can:

1. Open a generated default workspace.
2. Upload a PDF or TXT file.
3. Add a single web page URL.
4. See processing job status.
5. Extract and clean text.
6. Create chunks and embeddings.
7. Store vectors in Qdrant.
8. Ask questions and receive RAG-based answers.
9. See answer sources.
10. Add products with prices, descriptions, categories, and variants.
11. Search products using natural language.
12. Generate a domain-restricted API Key.
13. Copy a JavaScript, React, Vue, or Angular integration example.
14. Run the chatbot on an external website.
15. Reject out-of-scope and unsafe requests.
16. Collect customer and delivery information.
17. Show an order summary before creation.
18. Create an order only after explicit confirmation.
19. View paginated orders and customers.
20. Export orders as CSV.
21. Export customers as CSV.
22. Configure a webhook endpoint.
23. See webhook payload data and delivery status.
24. Inspect webhook attempts and retry failed temporary deliveries.
25. Create a support ticket through the chatbot.
26. View and update ticket status in the Support module.
27. Allow customers to ask for their ticket status.
28. Run the application with Docker Compose.
29. Use the existing Design System on every application page.
30. Operate without subscriptions, billing, or SaaS plan logic.

---

## 27. Deferred features

- SaaS subscriptions and billing.
- Multi-tenant customer onboarding.
- Advanced roles and permissions.
- Full Google Authentication.
- Full-site crawling and sitemap ingestion.
- Advanced OCR.
- Audio and video ingestion.
- Hybrid search.
- Reranking models.
- Fine-tuning.
- Advanced analytics.
- Distributed workers across many nodes.
- High availability.
- Separate event bus.
- Visual workflow builder.
- Full inventory management.
- Payment processing.
- Shipping provider integrations.
- Advanced IP reputation system.
- Enterprise audit logs.
- SLA-based support plans.
- Automated support assignment at scale.

---

## 28. Final application architecture

The application consists of five connected modules:

1. **Knowledge Base:** file and URL ingestion, cleaning, chunking, embeddings, and RAG.
2. **AI Agent:** Gemini agent built with LangChain/LangGraph and controlled tools.
3. **Embeddable Chatbot:** domain-restricted API Key, JavaScript embed, and framework wrappers.
4. **Commerce CRM:** products, categories, variants, customers, orders, exports, and webhooks.
5. **Support Module:** customer tickets, status tracking, ticket conversations, and Agent handoff.

The simplest deployable architecture is:

```text
Next.js
MongoDB
Qdrant
Redis + BullMQ
Worker
Gemini
LangChain/LangGraph
Docker Compose
```

All heavy operations run asynchronously through the queue. All application pages use the existing Design System. The product is delivered as an application and does not include SaaS subscriptions or plan management.
