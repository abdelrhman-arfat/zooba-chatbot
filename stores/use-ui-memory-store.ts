import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface UIMemoryState {
  /** Recent search queries remembered across sessions */
  recentSearches: string[];
  /** Last active category id */
  lastCategoryId: string | null;
  /** UI display mode preference (e.g. grid vs list) */
  viewMode: "grid" | "list";
  /** Shimmer mode preference */
  shimmerMode: "shared" | "isolated";
}

interface UIMemoryActions {
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  removeRecentSearch: (query: string) => void;
  setLastCategoryId: (id: string | null) => void;
  setViewMode: (mode: "grid" | "list") => void;
  setShimmerMode: (mode: "shared" | "isolated") => void;
}

export type UIMemoryStore = UIMemoryState & UIMemoryActions;

const MAX_RECENT_SEARCHES = 10;

export const useUIMemoryStore = create<UIMemoryStore>()(
  persist(
    (set, get) => ({
      // Initial state
      recentSearches: [],
      lastCategoryId: null,
      viewMode: "grid",
      shimmerMode: "shared",

      // Actions
      addRecentSearch: (query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;

        const current = get().recentSearches;
        const filtered = current.filter(
          (item) => item.toLowerCase() !== trimmed.toLowerCase(),
        );

        set({
          recentSearches: [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES),
        });
      },

      removeRecentSearch: (query: string) => {
        set({
          recentSearches: get().recentSearches.filter((item) => item !== query),
        });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),

      setLastCategoryId: (lastCategoryId) => set({ lastCategoryId }),

      setViewMode: (viewMode) => set({ viewMode }),

      setShimmerMode: (shimmerMode) => set({ shimmerMode }),
    }),
    {
      name: "ui-memory-storage",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

