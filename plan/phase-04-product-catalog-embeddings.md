# Phase 4: Product & Service Catalog & Vector Embeddings

## 1. Goal & Scope
- **Requirements Covered**: Sections **13 (Product catalog), 14 (Product embeddings and search), 21 (Products API), 25 (Product edge cases)** + **Offered Services Catalog** (e.g., custom clothing printing, contracting/construction services, technical consultations).
- **Deliverable**: Full CRUD for **Categories** (flat list), **Products** (with variants, SKU, price, currency, status), and **Services** (`FIXED | STARTING_FROM | CUSTOM_QUOTE` pricing, deliverables, customer requirements, duration estimate); automatic BullMQ embedding sync (`product.embed`, `product.delete_vector`, `service.embed`, `service.delete_vector`) into Qdrant `product_vectors` & `service_vectors`; semantic search that **always hydrates live pricing & availability from MongoDB**; and the Products + Services UI.

---

## 2. Product Embedding & Search Flows

```mermaid
flowchart LR
    Save[Create / Update Product in MongoDB] --> Changed{Name, Desc, Category, or Variants changed?}
    Changed -->|Yes| EnqEmbed[Enqueue product.embed]
    EnqEmbed --> BuildText[buildProductSearchText]
    BuildText --> Embed[Gemini Embedding]
    Embed --> Upsert[Upsert to Qdrant product_vectors]
```

```mermaid
flowchart TD
    Query[Natural Language Product Query] --> EmbedQ[Embed Query]
    EmbedQ --> Qdrant[Search Qdrant product_vectors: filter workspaceId + optional categoryId]
    Qdrant --> IDs[Extract matching productIds]
    IDs --> Mongo[Load ACTIVE products from MongoDB by IDs]
    Mongo --> Live[Return live price, currency, variants & availability]
```

---

## 3. Folder Structure & File Ownership

```text
types/domain/
├── product.schema.ts                   # Shared Zod schemas (ProductInput, VariantInput, CategoryInput)
└── service.schema.ts                   # Shared Zod schemas (ServiceInput, PricingType, Deliverables)
lib/
├── services/
│   ├── category.service.ts             # listCategories, createCategory, updateCategory, deleteCategory
│   ├── product.service.ts              # createProduct, updateProduct, deleteProduct, toggleProductStatus, listProducts, getProductById
│   └── service-catalog.service.ts      # createService, updateService, deleteService, toggleServiceStatus, listServices, getServiceById
├── vector/
│   ├── product-vectors.ts              # buildProductSearchText, upsertProductVector, deleteProductVector, searchProductIds
│   └── service-vectors.ts              # buildServiceSearchText, upsertServiceVector, deleteServiceVector, searchServiceIds
└── queue/jobs/
    ├── product.jobs.ts                 # enqueueProductEmbed, enqueueProductDeleteVector
    └── service.jobs.ts                 # enqueueServiceEmbed, enqueueServiceDeleteVector
worker/processors/
├── product-embed.ts                    # Loads product + category, builds text, embeds & upserts Qdrant
├── product-delete-vector.ts            # Deletes point from product_vectors
├── service-embed.ts                    # Loads service + category, builds text, embeds & upserts Qdrant
└── service-delete-vector.ts            # Deletes point from service_vectors
app/api/
├── categories/route.ts                 # GET, POST /api/categories
├── categories/[id]/route.ts            # PATCH, DELETE /api/categories/:id
├── products/route.ts                   # GET, POST /api/products (search, categoryId, status, page, limit)
├── products/[id]/route.ts              # GET, PATCH, DELETE /api/products/:id
├── services/route.ts                   # GET, POST /api/services (search, categoryId, pricingType, status, page, limit)
└── services/[id]/route.ts              # GET, PATCH, DELETE /api/services/:id
app/(app)/products/page.tsx
app/(app)/services/page.tsx
components/modules/products/
├── products-table.tsx                  # Name, SKU, category, price, variants count, status toggle, actions
├── product-form-dialog.tsx             # react-hook-form + zod + dynamic variants editor
└── category-manager-dialog.tsx         # Flat category create/edit/delete
components/modules/services/
├── services-table.tsx                  # Name, category, pricingType, basePrice, duration, status toggle, actions
└── service-form-dialog.tsx             # react-hook-form + zod + deliverables/requirements editor
```

---

## 4. Detailed Design, Small Functions & Edge Cases

### 4.1 Searchable Text Builder (`buildProductSearchText`)
Pure function in `lib/vector/product-vectors.ts`:
- Formats non-empty fields cleanly:
  - `Product: <name>`
  - `Category: <categoryName>` (if assigned)
  - `Description: <shortDescription / description>` (if present)
  - `Variants: <variant names & attributes>` (if present)
  - `Price: <price> <currency>` (if present)

### 4.2 Live MongoDB Hydration Rule (Section 14)
- **Never** return prices, stock, or active status from Qdrant vector payloads.
- `searchProductsBySemantics(workspaceId, query, categoryId?)` returns only `ACTIVE` products fetched fresh from MongoDB, preserving Qdrant relevance order.

### 4.3 Edge Cases
- **Product without description or price**: `buildProductSearchText` skips missing optional fields; UI displays `"Price not set"` / `"—"` safely.
- **Inactive product**: Excluded from customer-facing semantic search results; operator still sees it in `/products` with `INACTIVE` badge.
- **Variant with different price**: Each variant supports its own `price`, `sku`, `inventoryStatus`, and `attributes` (`Record<string, string>`).
- **Deleted product**: Removed/soft-deleted in MongoDB and `product.delete_vector` removes its vector from Qdrant immediately.
- **Slug collision**: `createProduct` generates a workspace-unique slug (appending short suffix if needed).

---

## 5. Clean Code Guard & Verification
- [ ] Shared Zod schema in `types/domain/product.schema.ts` used by both API routes and React Hook Form (no duplicated validation rules).
- [ ] `createProduct` / `updateProduct` functions ≤ 20 lines each, delegating slugging and job enqueueing to small helpers.
- [ ] `npx tsc --noEmit` & `npm run lint` pass.
- [ ] **Manual**: Create category + product with 2 variants, edit price/description, deactivate, delete — verify MongoDB and Qdrant `product_vectors` stay consistent.
