# State Management Architecture & Conventions

## State Separation Principles

1. **Server State (`@tanstack/react-query`)**:
   - All external API fetching, caching, and server mutations belong in TanStack Query hooks (`app/hooks/api/`).
   - Do not duplicate API data in global client stores.

2. **Client State (`zustand`)**:
   - Stores in `stores/` manage purely client-side UI states, user session flags, and interactive preferences.
   - For state that must survive browser reloads (like recent searches, theme, or filter memory), use Zustand's `persist` middleware with `localStorage`.

3. **URL & Cookie State**:
   - Locale preferences are stored in the `locale` HTTP cookie via `setLocale` server actions and read server-side by `next-intl`.
   - Filter and pagination indices should ideally be mirrored in URL search parameters when sharable links are required.

## Available Stores
- [`useCounterStore`](./zustand-stores.md#usecounterstore): Demo numeric counter store.
- [`useUIMemoryStore`](./zustand-stores.md#useuimemorystore): Persistent store for UI memory (recent searches, last visited category, display mode preferences).

