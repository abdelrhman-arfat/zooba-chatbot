
# Project Context

## 1. Technology Stack

This project is built using **Next.js** and **TypeScript** as the primary frontend framework.

The codebase should follow modern **Next.js App Router** architecture and leverage TypeScript for strong type safety, maintainability, and scalability.

Primary libraries used throughout the project:

* **Next.js** – Application framework
* **TypeScript** – Static typing
* **Tailwind CSS** – Styling
* **Motion** – UI animations (`motion/react`)
* **Axios** – HTTP client
* **React Hook Form** – Form state management
* **Zod** – Schema validation
* **@hookform/resolvers** – React Hook Form + Zod integration
* **@tanstack/react-query** – Server state management and caching
* **next-intl** – Internationalization (i18n)
* **clsx** – Conditional class names
* **tailwind-merge** – Tailwind class merging
* **Sonner** – Toast notifications

The project should consistently use these libraries instead of introducing alternative solutions unless there is a justified architectural reason.

---

## 2. Development Principles

The application should follow modern Next.js and TypeScript best practices.

General principles include:

* Build scalable and maintainable features.
* Prefer reusable and strongly typed solutions.
* Keep business logic separate from presentation when appropriate.
* Use TypeScript instead of `any` whenever possible.
* Prefer composition over duplication.
* Keep code simple, predictable, and easy to extend.
* Follow the App Router conventions and recommended Next.js patterns.
* Write code that is production-ready and easy to maintain.

---

## 3. Business Domain

This application is an **equipment management and booking platform** connecting tenants (renters) with lessors (owners). It supports individual and company customers.

The primary business areas include:

* Equipment booking
* Service order management
* Spare parts management
* Customer requests
* Booking lifecycle management
* Order tracking
* Equipment availability
* Scheduling and reservations
* Loyalty points and discounts
* Reviews and ratings

Every feature should align with these business workflows and support a scalable, enterprise-ready architecture.

### 3.1 Business Logic Hints (for AI agents)

**Auth & Profile**
- Phone + OTP only. No password/email auth. Flow: register/login (send OTP) → verify code (returns the token).
- Two user types: `individual` and `company`. Companies (`user_type: company`) can be `tenant` or `lessor` and must submit 3 documents (identity, commercial, tax) at registration.
- Profile is editable (partial update); token must persist and be sent as `Bearer` on every AUTH request.
- Handle special auth states distinctly: not activated (`needActive` → OTP flow), blocked (`blocked` → force logout), session expired (`unauthenticated` → redirect to login).

**Equipment Catalog & Booking (multi-step flow)**
- Browsing is public; booking requires auth.
- Booking is always multi-step: create draft (location + rental period) → pick action (`buy` | `inquiry` | `pricing_order`) → preview finance → confirm (`book-now`) → pay deposit (signature image required).
- Rental period: `rental_period_type` in `daily|weekly|monthly`; monthly accepts duration presets `1_3`, `3_6`, `6_plus`.
- Booking status machine: `pending → deposit_paid → confirmed → contacted → on_way → delivered → in_progress → completed|cancelled|expired`. Drive UI states and badges from this.

**Products / Spare Parts Orders**
- Public catalog, filterable by brand/model/part type/stock/price. Auth required to order.
- Delivery choice drives required fields: `with_delivery=true` → `city_id` + `address`; `with_delivery=false` → `branch_id`.
- Order status: `pending → confirmed → packing → on_delivery → completed|cancelled`.

**Service Bookings**
- Customer submits a maintenance/technical request (project description, optional site visit, up to 5 asset files).
- `requester_type: company` adds 4 extra required fields.
- Status: `pending → technical_review → offer_sended → contract_signing → on_progress → completed|cancelled`. Cancel allowed early and requires a reason.

**Unified Bookings (Dashboard)**
- One endpoint returns all booking types (`equipment_booking`, `products_order`, `service_booking`) with type/status filters and per-status counts. Use it for the "My Bookings" hub and tab badges.

**Money & Loyalty**
- All money is integer **halalat** (1 SAR = 100 halalat). Display by formatting with 2 decimals; never send floats.
- Finance responses expose a `loyalty_preview` (earn/redeem estimates) and support `use_discount` + `use_points` params — points redeem is opt-in, server validates against balance.
- Loyalty has its own balance/policy/transactions endpoints (earn/redeem/refund/adjust).

**Contracts & Files**
- Contracts are PDF binaries (not JSON) — handle as file downloads.
- File uploads are size/type-limited per resource (identity docs 5 MB, profile image 2 MB, booking assets 10 MB each, max 5).

### 3.2 Data Conventions

- Responses use a fixed envelope: `key`, `msg`, `code`, `response_status`, `data`. Success = `key: "success"`; never rely on HTTP status alone.
- Lists nest items under `data.items` with `data.pagination` (page/per_page params; `next_page_url`/`perv_page_url` for infinite scroll — note the backend `perv` spelling).
- Localized content is served server-side via the `Accept-Language` header — always send the current locale.
- Dates come as `Y-m-d H:i:s`.
- Empty payloads return `data: null` — always guard for `null`.

---

## 4. Project Goals

The goal is to build a modern, high-performance, scalable web application that provides:

* Excellent user experience
* High maintainability
* Strong type safety
* Clear separation of concerns
* Consistent architecture
* Internationalization support
* Responsive design
* Production-ready code quality

