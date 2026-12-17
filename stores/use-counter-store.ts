import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type CounterState = {
  count: number;
};

type CounterActions = {
  increment: () => void;
  decrement: () => void;
  reset: () => void;
};

type CounterStore = CounterState & CounterActions;

export const useCounterStore = create<CounterStore>((set) => ({
  // Initial state
  count: 0,
  // Actions
  increment: () =>
    set((state) => ({
      count: state.count + 1,
    })),

  decrement: () =>
    set((state) => ({
      count: state.count - 1,
    })),

  reset: () => set({ count: 0 }),
}));
