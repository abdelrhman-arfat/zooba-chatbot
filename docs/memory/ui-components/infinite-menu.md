# InfiniteMenu Component

## File Location
- **Component**: `app/_components/ui/menu/InfiniteMenu.tsx`
- **Subcomponents**: `ItemPreviewCard.tsx`
- **Types**: `app/@types/ui/infinite-menu.types.ts` / `types/ui`
- **Docs Demo**: `app/_components/docs/demos/InfiniteMenuDemo.tsx`

## Overview
An async dropdown picker with virtual infinite scroll, debounced search, keyboard arrow navigation, isolated/shared skeleton shimmer states, and an optional side preview card for rich item metadata.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `fetcher` | `(params: PaginationParams) => Promise<PaginatedData<T>>` | **Required** | Async paginated fetcher |
| `page` | `number` | `1` | Initial page |
| `per_page` | `number` | `10` | Items per page batch |
| `getItemId` | `(item: T) => string \| number` | `item.id` | Id extractor |
| `getItemTitle` | `(item: T) => string` | `item.title` | Title extractor |
| `showPreview` | `boolean` | `true` | Enables side preview card |
| `searchable` | `boolean` | `true` | Debounced internal search bar |
| `skeletonTone` | `"neutral" \| "brand" \| "navy"` | `"neutral"` | Skeleton palette |

## Usage Example
```tsx
import { InfiniteMenu } from "@/app/_components/ui/menu";

<InfiniteMenu
  fetcher={fetchEquipment}
  per_page={10}
  placeholder="Select machinery..."
  onSelect={(item) => setSelectedEquipment(item)}
/>
```

