# Frontend Feature Memory & Architecture Map

> This directory is the single source of truth for frontend feature context, component specifications, state management, and conventions in this repository. Follow `.agents/rules/memory.md` before exploring or modifying frontend code.

---

## 🗺️ System Map

```
docs/memory/
├── README.md                      # This main map and directory index
├── ui-components/                 # Design system & reusable UI components
│   ├── README.md                  # Component overview & design rules
│   ├── infinite-menu.md           # Async dropdown with pagination & preview
│   ├── skeleton.md                # Shimmer loading system (shared & isolated)
│   ├── signature-pad.md           # Canvas signature pad with DPR support
│   ├── pagination.md              # Accessible pagination (Laravel & standard)
│   ├── search-box.md              # Typeahead search with debounced skeletons
│   ├── category-mega-menu.md      # Multi-column mega menu with backdrop
│   ├── currency.md                # SAMA 2025 Saudi Riyal symbol & currencies
│   ├── language-switcher.md       # Locale switcher with cookie persistence
│   ├── animated-slider.md         # Motion-powered carousel & autoplay
│   ├── scroll-area.md             # Horizontal snap-scroll container
│   ├── images.md                  # SafeImage fallback & ResponsiveImage picture
│   └── form-button.md             # Form submit button with loading states
├── state-management/              # Global & persistent client state
│   ├── README.md                  # State architecture principles
│   └── zustand-stores.md          # Zustand stores & persistent UI memory
└── architecture/                  # Next.js App Router & system patterns
    └── README.md                  # RSC boundaries, i18n routing & API patterns
```

---

## 🚀 Quick Reference: Core Technologies

| Concern | Technology | Notes |
|---|---|---|
| **Framework** | Next.js 16 (App Router) | Server Components default; Client Components explicit |
| **Animation** | Motion (`motion/react`) | No `framer-motion` imports; hardware-accelerated transitions |
| **Styling** | Tailwind CSS v4 | Use `cn()` (`clsx` + `tailwind-merge`) |
| **i18n** | `next-intl` | Bilingual: English (`en`) & Arabic (`ar`), RTL support |
| **Server State** | `@tanstack/react-query` | Asynchronous data fetching, caching, pagination |
| **Client State** | `zustand` | Lightweight stores with `persist` middleware |
| **Forms** | `react-hook-form` + `zod` | Validated via `@hookform/resolvers/zod` |
| **Notifications** | `sonner` | Toasts for user feedback |

---

## 📦 UI Component Registry

All UI components live in `app/_components/ui/` and are documented with live interactive previews in the Docs showcase at `app/_components/docs/` (rendered at the root route `/`).

| Component | Source Path | Key Features |
|---|---|---|
| [`InfiniteMenu`](./ui-components/infinite-menu.md) | `app/_components/ui/menu/InfiniteMenu.tsx` | Infinite scroll fetcher, debounced search, side preview card |
| [`Skeleton`](./ui-components/skeleton.md) | `app/_components/ui/skeleton/` | Shared & isolated shimmer modes, cards, text lines, menu rows |
| [`SignaturePad`](./ui-components/signature-pad.md) | `app/_components/ui/signature-pad/SignaturePad.tsx` | Canvas drawing, PNG data URL output, resize repaint, error display |
| [`Pagination`](./ui-components/pagination.md) | `app/_components/ui/pagination/Pagination.tsx` | Laravel API & standard props, sibling ellipsis, localized count |
| [`SearchBox`](./ui-components/search-box.md) | `app/_components/ui/search/SearchBox.tsx` | Typeahead dropdown, simulated latency, isolated shimmer stagger |
| [`CategoryMegaMenu`](./ui-components/category-mega-menu.md) | `app/_components/ui/categories/CategoryMegaMenu.tsx` | Multi-column flyout, animated indicator, blurry backdrop, localized |
| [`Currency`](./ui-components/currency.md) | `app/_components/ui/currency/Currency.tsx` | Official SAMA 2025 Saudi Riyal symbol, USD, EUR, EGP |
| [`LanguageSwitcher`](./ui-components/language-switcher.md) | `app/_components/ui/language-switcher/LanguageSwitcher.tsx` | Animated menu, server cookie persistence, Arabic RTL switch |
| [`AnimatedSlider`](./ui-components/animated-slider.md) | `app/_components/ui/sliders/AnimatedSlider.tsx` | Motion carousel, chunked pages, optional autoplay timer |
| [`ScrollArea`](./ui-components/scroll-area.md) | `app/_components/ui/scroll/ScrollArea.tsx` | Horizontal snap-scroll, boundary detection, navigation arrows |
| [`SafeImage` / `ResponsiveImage`](./ui-components/images.md) | `app/_components/ui/images/` | Fallback on image load error, responsive `<picture>` queries |
| [`FormButton`](./ui-components/form-button.md) | `app/_components/ui/FormButton.tsx` | Built-in loading spinner, disabled state, click handler |

---

## 💾 State & Memory Stores

Client-side state and persistent UI memory live in `stores/`:
- [`useCounterStore`](./state-management/zustand-stores.md#usecounterstore): Simple state demonstration.
- [`useUIMemoryStore`](./state-management/zustand-stores.md#useuimemorystore): Persistent UI memory (recent searches, last selected category, view mode, shimmer mode) backed by `localStorage` via Zustand `persist`.
- Cookie-based locale memory: Managed by `setLocale` server action and read by `next-intl` request config.

---

## 🔄 Updating Memory

When adding or modifying components or features:
1. Update or create the relevant `.md` documentation file under `docs/memory/{feature-name}/`.
2. Update this `docs/memory/README.md` to keep the main index synchronized.
3. Update `AGENTS.md` if the change affects project-wide architecture, conventions, or guidelines.

