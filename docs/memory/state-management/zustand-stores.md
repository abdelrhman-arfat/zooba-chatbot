# Zustand Stores & Persistence Logic

## Directory
All client stores are located in `stores/` and exported via `stores/index.ts`.

---

## 1. `useUIMemoryStore` (`stores/use-ui-memory-store.ts`)

### Purpose
Stores client-side interactive memory that persists across page refreshes and browser sessions using `localStorage` and `persist` middleware.

### State Fields
- `recentSearches: string[]`: History of the last 10 search queries entered in `SearchBox`.
- `lastCategoryId: string | null`: The ID of the last active category browsed in `CategoryMegaMenu`.
- `viewMode: "grid" | "list"`: User interface density and layout preference.
- `shimmerMode: "shared" | "isolated"`: Preferred shimmer wave mode across skeleton loaders.

### Actions
- `addRecentSearch(query: string)`: Prepends a unique trimmed search query, capping the list at 10 items.
- `removeRecentSearch(query: string)`: Removes a single query.
- `clearRecentSearches()`: Empties the search history.
- `setLastCategoryId(id: string | null)`: Updates the remembered category.
- `setViewMode(mode: "grid" | "list")`: Toggles layout mode.
- `setShimmerMode(mode: "shared" | "isolated")`: Updates skeleton shimmer mode.

### Usage Example
```tsx
import { useUIMemoryStore } from "@/stores";

export function HeaderSearch() {
  const { recentSearches, addRecentSearch } = useUIMemoryStore();

  const handleSelect = (query: string) => {
    addRecentSearch(query);
    // perform navigation...
  };
}
```

---

## 2. `useCounterStore` (`stores/use-counter-store.ts`)

Simple in-memory store demonstrating Zustand counter state management (`count`, `increment`, `decrement`, `reset`).

