# Skeleton Loading System

## File Location
- **Directory**: `app/_components/ui/skeleton/`
- **Components**: `Skeleton.tsx`, `SkeletonCard.tsx`, `SkeletonText.tsx`, `SkeletonGroup.tsx`, `SkeletonMenuItem.tsx`, `SkeletonPreviewCard.tsx`
- **Context**: `skeleton.context.ts`
- **Types**: `app/@types/ui/skeleton.props.ts` / `types/ui`
- **Docs Demo**: `app/_components/docs/demos/SkeletonDemo.tsx`

## Shimmer Modes
1. **Shared Shimmer (`shimmerMode="shared"`)**: One viewport-wide synchronized shimmer wave sweeps across all skeletons simultaneously using `background-attachment: fixed`. Best for full-page dashboards.
2. **Isolated Shimmer (`shimmerMode="isolated"`)**: Each individual element has its own self-contained wave (`background-attachment: local`). Siblings are staggered using `animationDelay` (e.g. `100ms`, `200ms`). Best for standalone cards or dropdown menus.

## Compound Components
- `Skeleton`: Base shape primitive (`rect`, `text`, `circle`, `pill`).
- `SkeletonText`: Multi-line paragraph placeholder with custom `lastLineWidth`.
- `SkeletonCard`: Standard card placeholder with header image and text lines.
- `SkeletonGroup`: Context provider distributing `shimmerMode` and screen-reader accessibility labels.
- `SkeletonMenuItem`: Dropdown item row placeholder with optional avatar.

## Usage Example
```tsx
import { SkeletonGroup, SkeletonCard } from "@/app/_components/ui/skeleton";

<SkeletonGroup label="Loading catalog items" shimmerMode="isolated">
  <div className="grid grid-cols-3 gap-6">
    <SkeletonCard animationDelay="0ms" />
    <SkeletonCard animationDelay="150ms" />
    <SkeletonCard animationDelay="300ms" />
  </div>
</SkeletonGroup>
```

