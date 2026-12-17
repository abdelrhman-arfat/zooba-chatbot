# CategoryMegaMenu Component

## File Location
- **Component**: `app/_components/ui/categories/CategoryMegaMenu.tsx`
- **Types**: `types/ui` (`CategoryMegaMenuProps`, `MainCategory`, `CategoryChild`)
- **Docs Demo**: `app/_components/docs/demos/CategoryMegaMenuDemo.tsx`

## Overview
A high-end e-commerce style category mega-menu navigation bar. Displays top-level categories with an animated sliding underline indicator. Hovering opens an expansive multi-column grid with bold category sections and grandchild links, complemented by a smooth blurry background backdrop.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `categories` | `MainCategory[]` | **Required** | Tree data containing id, name, badge, and children |
| `openDelay` | `number` | `600` | Delay in ms before hover opens submenu |
| `closeDelay` | `number` | `300` | Delay in ms before submenu closes on mouse leave |
| `onItemClick` | `(item: MainCategory \| CategoryChild) => void` | `undefined` | Click callback on any menu item |
| `overlayClassName` | `string` | `undefined` | Custom classes for blurry overlay backdrop |

## Localization Support
Names and badges support either raw strings or bilingual objects `{ en: string, ar: string }`. The component uses `useLocalized()` to automatically display the correct string for the active locale.

## Usage Example
```tsx
import { CategoryMegaMenu } from "@/app/_components/ui/categories/CategoryMegaMenu";

<CategoryMegaMenu
  categories={categoryTree}
  openDelay={200}
  closeDelay={200}
  onItemClick={(item) => navigateToCategory(item.id)}
/>
```

