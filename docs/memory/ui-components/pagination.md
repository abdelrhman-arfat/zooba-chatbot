# Pagination Component

## File Location
- **Component**: `app/_components/ui/pagination/Pagination.tsx`
- **Types**: `app/@types/ui/pagination.types.ts` / `types/ui`
- **Docs Demo**: `app/_components/docs/demos/PaginationDemo.tsx`

## Overview
A responsive, accessible pagination bar that dynamically calculates smart page ranges with sibling boundaries and ellipsis indicators. It supports both camelCase props and snake_case API responses (like Laravel pagination envelopes).

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `current_page` / `currentPage` | `number` | `1` | Active page (1-based) |
| `latest_page` / `totalPages` / `last_page` | `number` | `1` | Total page count |
| `total_items` / `totalItems` | `number` | `undefined` | Total records count for summary text |
| `per_page` / `itemsPerPage` | `number` | `1` | Items per page |
| `siblingCount` | `number` | `1` | Visible siblings beside current page |
| `showSummary` | `boolean` | `true` | Displays "Showing X to Y of Z items" |
| `showFirstLast` | `boolean` | `false` | Displays double-chevron first/last jump buttons |
| `onPageChange` / `onChange` | `(page: number) => void` | `undefined` | Callback on page click |

## Usage Example
```tsx
import { Pagination } from "@/app/_components/ui/pagination/Pagination";

export function EquipmentList({ data, onPageChange }) {
  return (
    <Pagination
      current_page={data.pagination.current_page}
      latest_page={data.pagination.total_pages}
      total_items={data.pagination.total_items}
      per_page={data.pagination.per_page}
      onPageChange={onPageChange}
      showSummary
    />
  );
}
```

## RTL / Internationalization
Automatically adapts Chevron icons according to the current locale (`next-intl`), flipping left/right directions for Arabic RTL without layout breakage.

