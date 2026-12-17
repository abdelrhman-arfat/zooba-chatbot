# Phase 2: BoardUI App Shell, Navigation & Dashboard

## 1. Goal & Scope
- **Requirements Covered**: Sections **3 (Design System rules), 4 (Initial application experience & Main navigation), 26.1, 26.29, 26.30**.
- **Deliverable**: Main application shell using BoardUI components, automatic `My Workspace` initialization without login/onboarding gates, all 9 navigation routes wired cleanly, Overview Dashboard with live workspace metrics, and Workspace Settings page.
- **Non-Goals**: No Google Auth gate, no subscription/plan/billing pages.

---

## 2. User Entry & Navigation Flow

```mermaid
flowchart LR
    Visit[Operator opens / or /dashboard] --> Layout[app/(app)/layout.tsx]
    Layout --> Bootstrap[getOrCreateDefaultWorkspace]
    Bootstrap --> Shell[BoardUI AppShell + 9-Item Sidebar]
    Shell --> Dash[/dashboard - Overview KPIs]
    Shell --> KB[/knowledge-base]
    Shell --> Chat[/chat]
    Shell --> Prod[/products]
    Shell --> Svc[/services]
    Shell --> Ord[/orders]
    Shell --> Cust[/customers]
    Shell --> Supp[/support]
    Shell --> Int[/integrations]
    Shell --> Set[/settings]
```

---

## 3. Folder Structure & File Ownership

```text
app/(app)/
├── layout.tsx                          # Server layout: workspace bootstrap + DirectionProvider + AppShell
├── dashboard/page.tsx                  # Dashboard page
├── settings/page.tsx                   # Workspace settings page
├── knowledge-base/page.tsx             # Route shell (implemented in Phase 3)
├── chat/page.tsx                       # Route shell (implemented in Phase 5)
├── products/page.tsx                   # Route shell (implemented in Phase 4)
├── services/page.tsx                   # Route shell (implemented in Phase 4)
├── orders/page.tsx                     # Route shell (implemented in Phase 7)
├── customers/page.tsx                  # Route shell (implemented in Phase 7)
├── support/page.tsx                    # Route shell (implemented in Phase 9)
└── integrations/page.tsx               # Route shell (implemented in Phase 6 & 8)
app/api/workspace/route.ts              # GET, PATCH /api/workspace
components/modules/dashboard/
├── app-navigation.ts                   # Typed 9-item nav definition + @remixicon/react icons
├── app-shell-frame.tsx                 # Client wrapper around BoardUI AppShell
├── dashboard-overview.tsx              # KPI summary cards + recent activity feed
└── workspace-settings-form.tsx         # react-hook-form + zod workspace name form
lib/services/
└── dashboard.service.ts                # getDashboardSummary(workspaceId)
```

---

## 4. Detailed Design & Small Functions

### 4.1 Navigation Definition (`components/modules/dashboard/app-navigation.ts`)
Exact 9 items from Section 4:
1. `Dashboard` (`/dashboard`, `RiDashboardLine`)
2. `Knowledge Base` (`/knowledge-base`, `RiBookOpenLine`)
3. `Chat` (`/chat`, `RiChat3Line`)
4. `Products` (`/products`, `RiShoppingBag3Line`)
5. `Orders` (`/orders`, `RiFileList3Line`)
6. `Customers` (`/customers`, `RiUserLine`)
7. `Support` (`/support`, `RiCustomerService2Line`)
8. `Integrations` (`/integrations`, `RiPlugLine`)
9. `Settings` (`/settings`, `RiSettings3Line`)

### 4.2 Dashboard Service (`lib/services/dashboard.service.ts`)
- `getDashboardSummary(workspaceId: string): Promise<DashboardSummary>`:
  - Parallel `countDocuments({ workspaceId })` for:
    - `readySourcesCount` (`status: "READY"`)
    - `failedSourcesCount` (`status: "FAILED"`)
    - `activeProductsCount` (`status: "ACTIVE"`)
    - `totalOrdersCount`
    - `totalCustomersCount`
    - `openTicketsCount` (`status: { $in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER"] }`)
  - `recentOrders`: last 5 orders (`id`, `total`, `currency`, `status`, `createdAt`).
  - `recentTickets`: last 5 tickets (`id`, `ticketNumber`, `subject`, `status`, `priority`).

### 4.3 BoardUI Compliance
- Use existing `@/components/application/app-shell/*`, `@/components/base/*`, `@/components/foundations/direction/direction`, and `@/components/foundations/scroll-fade/scroll-fade`.
- Merge classes exclusively with `cx()` from `@/utils/cx`.
- Use BoardUI semantic tokens (`bg-background-full`, `bg-background-primary-default`, `text-text-primary`, `border-border-button-default`) and composite typography utilities (`text-title-2-medium`, `text-body-regular`).
- Support RTL/LTR via logical CSS utilities (`ms-`, `me-`, `ps-`, `pe-`).

---

## 5. Edge Cases
- **First-ever load with empty DB**: `app/(app)/layout.tsx` calls `getOrCreateDefaultWorkspace()` so `My Workspace` is immediately available without errors.
- **Root `/` route**: Redirect `/` to `/dashboard` (or render Dashboard directly) so the operator lands on the Dashboard on first open (Section 4.3).
- **Dark mode & RTL**: Verified via BoardUI token system without `dark:` raw color overrides.

---

## 6. Clean Code Guard & Verification
- [ ] Zero raw Tailwind colors or hex/oklch literals; zero `framer-motion` imports (use `motion/react` if animated).
- [ ] Zero SaaS/billing/subscription UI elements in the `(app)` shell.
- [ ] **Automated**: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- [ ] **Manual**: Open `/` → redirects/opens `/dashboard`, `My Workspace` is shown in header, all 9 sidebar links navigate cleanly in both light and dark mode.
