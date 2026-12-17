# Phase 7: Guided Order Creation, Payment Status, CRM & Exports

## 1. Goal & Scope
- **Requirements Covered**: Sections **15 (Order creation through the Agent), 16 (CRM pages), 17 (Export orders and customers), 21 (Orders & Customers API), 25 (Order & export edge cases)** + **Order-by-ID lookup, Payment URL issuance & Paid status tracking**.
- **Deliverable**: Multi-turn guided order & service booking state machine (`NO_ORDER` → `CREATED`) supporting both **Products** and **Services** (fixed-price or quote-based services like clothing printing / site visits) with explicit confirmation & idempotency key; Payment URL issuance & Paid confirmation flow; Orders & Order Details pages; Customers & Customer Details pages; bounded pagination (`page`, `limit`); and UTF-8 CSV + JSON exports.

---

## 2. Guided Order & Payment Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> NO_ORDER
    NO_ORDER --> COLLECTING_ITEMS: Customer asks to buy
    COLLECTING_ITEMS --> COLLECTING_CUSTOMER_DATA: Active product, variant & qty confirmed
    COLLECTING_CUSTOMER_DATA --> COLLECTING_ADDRESS: Name & phone collected
    COLLECTING_ADDRESS --> REVIEWING_ORDER: Address & city collected
    REVIEWING_ORDER --> WAITING_CONFIRMATION: Show full summary & ask confirmation
    WAITING_CONFIRMATION --> CREATED: Explicit confirmation (idempotent save, paymentStatus=UNPAID)
    CREATED --> PAYMENT_PENDING: issuePaymentUrl() -> paymentUrl issued
    PAYMENT_PENDING --> PAID: Payment callback / mark paid -> paidAt set, mention PAID
    WAITING_CONFIRMATION --> COLLECTING_ITEMS: Customer edits product/qty
    WAITING_CONFIRMATION --> CANCELLED: Customer rejects
```

---

## 3. Folder Structure & File Ownership

```text
types/domain/
└── order.schema.ts                     # OrderDraft, OrderItem, OrderStatus, PaymentStatus, CustomerInput
lib/ai/agent/
└── order-flow.ts                       # Pure state transitions, missing-field detector, summary formatter
lib/services/
├── customer.service.ts                 # upsertCustomer(), listCustomers(), getCustomerDetails()
├── order.service.ts                    # createConfirmedOrder(), getOrderByIdOrNumber(), listOrders(), updateOrderStatus()
└── payment.service.ts                  # issueOrderPaymentUrl(), markOrderAsPaid()
lib/export/
├── csv.ts                              # escapeCsvCell(), toUtf8CsvBuffer() (with \uFEFF BOM)
└── json.ts                             # toSafeJsonExport()
app/api/orders/
├── route.ts                            # GET /api/orders?page=1&limit=20&status=&paymentStatus=&q=&from=&to=
├── export/route.ts                     # GET /api/orders/export?format=csv|json&status=&q=
└── [id]/
    ├── route.ts                        # GET /api/orders/:id
    ├── status/route.ts                 # PATCH /api/orders/:id/status
    ├── payment-link/route.ts           # POST /api/orders/:id/payment-link
    └── mark-paid/route.ts              # POST /api/orders/:id/mark-paid
app/api/public/payments/
└── callback/route.ts                   # POST /api/public/payments/callback (signed webhook/redirect callback)
app/api/customers/
├── route.ts                            # GET /api/customers?page=1&limit=20&q=
├── export/route.ts                     # GET /api/customers/export?format=csv|json&q=
└── [id]/route.ts                       # GET /api/customers/:id
app/(app)/orders/
├── page.tsx                            # Orders list + filters (status, paymentStatus, date) + export
└── [id]/page.tsx                       # Order details + paymentStatus/paymentUrl + chatSession + webhook status
app/(app)/customers/
├── page.tsx                            # Customers list + search + export
└── [id]/page.tsx                       # Customer profile + saved addresses + orders + tickets
components/modules/orders/
├── orders-table.tsx
└── order-details-view.tsx
components/modules/customers/
├── customers-table.tsx
└── customer-details-view.tsx
```

---

## 4. Detailed Design & Implementation Instructions

### 4.1 Order Creation & Payment Rules
1. **Never auto-create**: Mentioning a product never creates an order; explicit confirmation in `WAITING_CONFIRMATION` is required.
2. **Idempotency**: Bind `idempotencyKey` (`sessionId + summaryHash`); retries return the existing order without duplicating.
3. **Server-side totals**: Re-fetch active products/variants from MongoDB to compute `subtotal`, `deliveryFee`, and `total`.
4. **Payment URL (`issueOrderPaymentUrl`)**:
   - Rejects if `order.paymentStatus === "PAID"` (returns message that order is already paid).
   - Generates a signed/tokenized checkout URL (`${PUBLIC_APP_URL}/pay/${order.orderNumber}?token=...` or configured gateway URL), saves `paymentUrl` & sets `paymentStatus = "PENDING"`.
5. **Mark Paid (`markOrderAsPaid`)**:
   - Validates signature/operator permission, sets `paymentStatus = "PAID"`, records `paidAt = new Date()`, appends a system/chat note if `chatSessionId` exists, and enqueues `order.paid` webhook.

### 4.2 CRM Pagination & CSV/JSON Exports (Sections 16 & 17)
- `clampPagination(page, limit)` enforces `page >= 1` and `1 <= limit <= 100` (default `20`).
- **Orders CSV columns**: `Order ID, Order Number, Creation Date, Status, Payment Status, Paid At, Customer ID, Customer Name, Phone, Delivery Address, Product Names, SKUs, Variants, Quantities, Subtotal, Delivery Fee, Total, Currency, Source`.
- **Customers CSV columns**: `Customer ID, Name, Phone, Email, Address, Number of Orders, Last Order Date, Creation Date`.
- **CSV escaping**: Wraps cells containing `,`, `"`, `\n`, `\r` in double quotes, doubles internal `"`, prepends UTF-8 BOM `\uFEFF`, and strips API keys/secrets.

---

## 5. Clean Code Guard & Verification
- [ ] Unit tests for `order-flow.ts`, `issueOrderPaymentUrl` (blocks duplicate link if already `PAID`), `markOrderAsPaid`, and `escapeCsvCell` (Arabic, quotes, commas, newlines).
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Create order in chat → ask for order by ID → request payment URL → complete payment → verify order shows `PAID` in `/orders/[id]` and agent mentions it as paid.
