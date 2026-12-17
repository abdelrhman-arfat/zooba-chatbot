# Phase 9: Support Module & Agent Handoff

## 1. Goal & Scope
- **Requirements Covered**: Sections **19 (Support module), 21 (Support API), 25 (Support edge cases)**.
- **Deliverable**: Support ticket CRUD, status workflow (`OPEN`, `IN_PROGRESS`, `WAITING_FOR_CUSTOMER`, `RESOLVED`, `CLOSED`, `CANCELLED`), manual priority (`LOW`, `NORMAL`, `HIGH`, `URGENT`), Agent tools for ticket creation & status lookup, Support list page (search, status/priority/date filters, pagination), and Ticket detail conversation view with clearly separated internal notes.

---

## 2. Agent Support Handoff & Ticket Flow

```mermaid
flowchart TD
    Chat[Customer Question] --> KB{Answered by KB?}
    KB -->|Yes| Ans[Return cited answer]
    KB -->|No / Requests Human| Offer[Ask: Would you like me to open a support ticket?]
    Offer -->|Yes| Collect[Collect name, contact, subject, description, optional orderId]
    Collect --> Confirm{Info complete?}
    Confirm -->|Ambiguous| Summary[Show summary & confirm]
    Confirm -->|Complete| Create[createSupportTicket -> generate ticketNumber]
    Summary --> Create
    Create --> Enq[Enqueue support.notification - non-blocking]
    Create --> Reply[Return ticketNumber to customer]
```

---

## 3. Folder Structure & File Ownership

```text
types/domain/
└── support.schema.ts                   # TicketStatus, TicketPriority, CreateTicketInput, AddMessageInput
lib/services/
└── support.service.ts                  # createTicket, listTickets, getTicketDetails, updateTicket, addTicketMessage, closeTicket, getCustomerTicketStatus
worker/processors/
└── support-notification.ts             # Async notification hook (ticket creation still succeeds on failure)
app/api/support/tickets/
├── route.ts                            # GET /api/support/tickets?page=1&limit=20&status=&priority=&q=, POST
└── [id]/
    ├── route.ts                        # GET, PATCH /api/support/tickets/:id
    ├── messages/route.ts               # POST /api/support/tickets/:id/messages (public or internal note)
    └── close/route.ts                  # POST /api/support/tickets/:id/close
app/(app)/support/
├── page.tsx                            # Ticket list + search + status/priority/date filters + pagination
└── [id]/page.tsx                       # Conversation history + internal notes + customer/order links
components/modules/support/
├── tickets-table.tsx
├── ticket-conversation.tsx             # Visual separation: customer/agent/operator vs internal notes
└── ticket-sidebar-actions.tsx          # Status, priority, close actions
```

---

## 4. Detailed Design, Small Functions & Edge Cases

### 4.1 Ticket Conversation & Visibility Isolation (Section 19.7)
- Each message in `support_tickets.messages` stores `{ id, authorType: "customer" | "agent" | "operator", visibility: "public" | "internal", content, createdAt }`.
- `getCustomerTicketStatus(workspaceId, ticketNumber)` returns `ticketNumber`, `status`, `subject`, `updatedAt`, and only `visibility === "public"` updates — **never** internal operator notes.

### 4.2 Edge Cases (Section 19.9)
- **Duplicate ticket prevention**: If an `OPEN` ticket already exists for the same `chatSessionId` and normalized `subject`, return the existing ticket instead of creating a duplicate.
- **Status lookup without ticket number**: `getSupportTicketStatus` prompts the customer for their `ticketNumber` (or phone/email to look up recent tickets).
- **Closed ticket**: Customer messaging on a `CLOSED` ticket is informed it's closed and offered a new follow-up ticket.
- **Invalid `orderId`**: Validate `orderId` belongs to the same `workspaceId` if provided; if not found, attach note/ask customer instead of failing silently.
- **No SLA promises**: System prompt & agent rules forbid promising response times.
- **Notification failure**: `support.notification` failure is logged in the worker without rolling back ticket creation.

---

## 5. Clean Code Guard & Verification
- [ ] Internal notes are strictly excluded from customer-facing responses and tool outputs.
- [ ] Reuses `clampPagination` and BoardUI table/badge/card/drawer components.
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Trigger ticket creation from chatbot, view in `/support`, filter by status/priority, open `/support/[id]`, post both an operator reply and an internal note, close ticket, and query ticket status in chat.
