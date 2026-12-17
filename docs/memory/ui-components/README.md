# UI Component System & Design Standards

## Overview

All shared UI components live in `app/_components/ui/` and export clean TypeScript interfaces from `types/ui`.
They follow these core principles:
1. **Design Quality**: Clean, modern aesthetics with subtle micro-interactions and smooth Motion transitions.
2. **Accessibility**: Semantic HTML, ARIA attributes, full keyboard navigability, and high-contrast focus rings.
3. **Internationalization**: Fully compatible with LTR (English) and RTL (Arabic), using `next-intl` translation keys.
4. **Performance**: Optimized renders, `React.memo` where appropriate, lazy animation triggers, and skeleton loading states.

## Component Index (Categorized)

### 🧭 Navigation
- [`InfiniteMenu`](./infinite-menu.md): Paginated infinite-scroll dropdown with preview card.
- [`CategoryMegaMenu`](./category-mega-menu.md): Multi-tier category navigation with animated indicator.
- [`Pagination`](./pagination.md): Dual-format (Laravel API + standard) page navigation.

### ✍️ Forms & Input
- [`SearchBox`](./search-box.md): Debounced async search with isolated skeleton shimmer.
- [`SignaturePad`](./signature-pad.md): Canvas signature drawing with PNG export.
- [`FormButton`](./form-button.md): Form submit button with loading and disabled states.

### ✨ Feedback & Display
- [`Skeleton`](./skeleton.md): Shimmer loading placeholder system with shared & isolated wave modes.
- [`Currency`](./currency.md): Official SAMA 2025 Saudi Riyal symbol and multi-currency formatter.
- [`LanguageSwitcher`](./language-switcher.md): Animated bilingual locale changer with cookie storage.

### 📐 Media & Layout
- [`AnimatedSlider`](./animated-slider.md): Hardware-accelerated Motion carousel with autoplay.
- [`ScrollArea`](./scroll-area.md): Horizontal snap-scroll container with edge detection.
- [`Images`](./images.md): Resilient `SafeImage` error fallback and `ResponsiveImage` picture element.

