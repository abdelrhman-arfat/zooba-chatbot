# SearchBox Component

## File Location
- **Component**: `app/_components/ui/search/SearchBox.tsx`
- **Types**: `types/ui` (`SearchBoxProps`, `SearchFetcher`, `SearchStatus`)
- **Docs Demo**: `app/_components/docs/demos/SearchBoxDemo.tsx`

## Overview
A typeahead search box designed for asynchronous queries. Features simulated or real network debounce, isolated shimmer skeleton rows during search execution, keyboard accessibility, and custom result row renderers.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `fetcher` | `(query: string) => Promise<T[]>` | **Required** | Search callback fetching results |
| `renderItem` | `(item: T) => ReactNode` | **Required** | Row renderer inside the dropdown popup |
| `getItemKey` | `(item: T) => string \| number` | `undefined` | Unique React key extractor |
| `open` | `boolean` | `undefined` | Open control state |
| `placeholder` | `string` | `undefined` | Placeholder text in input |
| `skeletonCount` | `number` | `5` | Number of skeleton rows shown during search |
| `searchDelayRange` | `{ min: number; max: number }` | `{ min: 400, max: 800 }` | Debounce/latency delay range in ms |
| `onItemClickListener` | `(item: T) => void` | `undefined` | Callback when item is clicked |
| `renderHeader` | `((items: T[]) => ReactNode) \| ReactNode` | `undefined` | Optional header rendered above results |
| `emptyLabel` | `string` | `undefined` | Text rendered when 0 results match |

## Usage Example
```tsx
import { SearchBox } from "@/app/_components/ui/search/SearchBox";

<SearchBox<Product>
  open={isOpen}
  fetcher={async (query) => api.searchProducts(query)}
  getItemKey={(item) => item.id}
  renderItem={(item) => (
    <div className="flex justify-between py-1">
      <span className="font-medium">{item.name}</span>
      <span>{item.price} SAR</span>
    </div>
  )}
  onItemClickListener={(item) => router.push(`/products/${item.id}`)}
/>
```

