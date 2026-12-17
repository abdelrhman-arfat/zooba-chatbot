# SafeImage & ResponsiveImage Components

## File Location
- **Components**:
  - `app/_components/ui/images/SafeImage.tsx`
  - `app/_components/ui/images/ResponsiveImage.tsx`
- **Types**: `types/ui` (`SafeImageProps`, `ResponsiveSource`, `ResponsiveImageProps`)
- **Docs Demo**: `app/_components/docs/demos/ImageDemo.tsx`

## Overview
- `SafeImage`: Enhances Next.js `Image` with automatic error detection (`onError`) that gracefully displays an accessible placeholder (`ImageOffIcon`) instead of a broken browser icon or blank collapse.
- `ResponsiveImage`: Renders an HTML5 `<picture>` tag wrapping multiple `<source>` elements with media queries, delivering optimal image resolutions for mobile, tablet, and desktop screens.

## Key Props (`SafeImage`)
| Prop | Type | Default | Description |
|---|---|---|---|
| `src` | `string` | `undefined` | Image URL |
| `alt` | `string` | **Required** | Accessible description |
| `fallbackClassName` | `string` | `undefined` | Styles for error placeholder box |
| `fill` | `boolean` | `false` | Fills parent container |

## Key Props (`ResponsiveImage`)
| Prop | Type | Default | Description |
|---|---|---|---|
| `sources` | `ResponsiveSource[]` | `undefined` | Media query source breakpoints (`maxWidth`, `width`, `height`, `src`) |
| `src` | `string` | `undefined` | Fallback desktop image URL |
| `alt` | `string` | **Required** | Accessible description |

## Usage Example
```tsx
import { SafeImage } from "@/app/_components/ui/images/SafeImage";

<SafeImage
  src={user.avatarUrl}
  alt={user.fullName}
  width={80}
  height={80}
  className="rounded-full object-cover"
/>
```

