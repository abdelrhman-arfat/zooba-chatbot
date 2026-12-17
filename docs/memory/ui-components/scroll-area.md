# ScrollArea & SmoothScroll Components

## File Location
- **Components**:
  - `app/_components/ui/scroll/ScrollArea.tsx`
  - `app/_components/ui/scroll/SmothScroll.tsx`
- **Types**: `types/ui` (`ScrollAreaProps`)
- **Docs Demo**: `app/_components/docs/demos/ScrollAreaDemo.tsx`

## Overview
- `ScrollArea`: A horizontal touch-friendly snap-scroll container with boundary detection (disabling arrows when at start/end), RTL auto-calculation, and optional Motion container entry variants.
- `SmoothScroll`: Lenis-powered smooth scrolling wrapper for rich, momentum-based scrolling.

## Key Props (`ScrollArea`)
| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `T[]` | **Required** | Array of items rendered along the track |
| `renderItem` | `(item: T, index: number) => ReactNode` | **Required** | Card/element renderer |
| `getItemKey` | `(item: T, index: number) => string \| number` | `undefined` | React key extractor |
| `showArrows` | `boolean` | `true` | Left and right scroll action buttons |
| `animate` | `boolean` | `false` | Enables Motion stagger animation on mount |
| `trackClassName` | `string` | `undefined` | Custom classes for inner flex row |

## Usage Example
```tsx
import { ScrollArea } from "@/app/_components/ui/scroll/ScrollArea";

<ScrollArea
  items={categories}
  showArrows
  trackClassName="gap-4"
  renderItem={(category) => <CategoryCard key={category.id} data={category} />}
/>
```

