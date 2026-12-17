# AnimatedSlider Component

## File Location
- **Component**: `app/_components/ui/sliders/AnimatedSlider.tsx`
- **Types**: `types/ui` (`AnimatedSliderProps`)
- **Docs Demo**: `app/_components/docs/demos/AnimatedSliderDemo.tsx`

## Overview
A responsive horizontal carousel built with Motion (`motion/react`). Automatically calculates pages based on `visibleItems`, provides pagination indicators, supports an optional autoplay interval timer, and respects user accessibility preferences (`useReducedMotion`).

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `T[]` | **Required** | Array of items to slide through |
| `renderItem` | `(item: T, index: number) => ReactNode` | **Required** | Render callback for each slide item |
| `visibleItems` | `number` | `1` | Number of items visible per slide page |
| `gap` | `number` | `50` | Horizontal spacing between items (px) |
| `autoplay` | `boolean` | `false` | Enables automatic slide advancement |
| `interval` | `number` | `4000` | Autoplay transition interval in ms |
| `showArrows` | `boolean` | `false` | Displays left and right arrow navigation |
| `className` | `string` | `""` | Container styling |

## Usage Example
```tsx
import { AnimatedSlider } from "@/app/_components/ui/sliders/AnimatedSlider";

<AnimatedSlider
  items={featuredListings}
  visibleItems={3}
  gap={24}
  autoplay
  interval={5000}
  showArrows
  renderItem={(listing) => <ListingCard data={listing} />}
/>
```

