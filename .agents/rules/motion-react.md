name: motion-react
always: false
description: |
  Build React animations with Motion (motion/react, formerly Framer Motion) using a performance-first, restrained-UX approach: subtle micro-interactions, small bundle sizes, reduced-motion support, not flashy or heavy animation. Use for gestures (drag, hover, tap), scroll reveals, layout/shared-element transitions, modal/dialog transitions, accordions, carousels, or page transitions in React/Next.js. Also use to fix AnimatePresence exit issues, bundle size, Next.js "use client" errors, Tailwind transition conflicts, or scroll container layout bugs.

  Default posture: prefer the lightest tool that works, in order: CSS transition, then auto-animate, then Motion mini, then full Motion. Favor short, subtle motion (120-260ms, small distances) over long or large animation, and always respect prefers-reduced-motion. Only build elaborate animation if explicitly requested.

# Motion (motion/react) — Performance & Restraint First
- use /motion-react skill for better flows 

## Philosophy (read this before writing any animation)

Default to **calm, fast, barely-there motion**. Animation should confirm what already happened (a click landed, a panel opened) — it should not be the main event unless the user explicitly asks for something expressive/marketing-style.

Rules of thumb:
- **Duration**: 120–260ms for UI feedback (hover, tap, toggle). 250–400ms for layout/page transitions. Anything longer needs a real justification (hero sections, storytelling).
- **Distance**: small translateY/X (8–24px), not 100px+ slides, unless building a deliberate hero/parallax section.
- **Opacity**: pair movement with opacity, don't animate opacity alone across large distances — it reads as slow.
- **Easing**: prefer `ease: "easeOut"` or a soft spring (`stiffness: 300–400, damping: 30+`) — avoid bouncy/elastic springs for ordinary UI (reserve for playful, explicitly-requested moments).
- **One animated property changing at a time where possible.** Stacking scale + rotate + blur + color on every element is what makes UIs feel "loud" and hard on the eyes — avoid it unless asked.
- **Don't animate on every render.** Animate state transitions (mount/unmount/toggle), not passive re-renders.
- **Always wrap the app (or animated tree) in `MotionConfig reducedMotion="user"`.** No exceptions — this is non-negotiable for accessibility.
- **Prefer the smallest capable API**: CSS `transition`/`animation` for simple hover/opacity/color changes (no JS needed) → `auto-animate` for list add/remove/reorder → Motion `useAnimate`/mini (2.3KB) for a single imperative animation → full `motion`/`LazyMotion` only when you need gestures, scroll-linking, or layout/shared-element transitions.

If a request sounds like it wants heavy/flashy animation (bouncing, spinning, exaggerated parallax, animating everything at once), build the calmer version by default and mention that a more expressive version is available if they want it — don't ask first, just note it briefly at the end.

## When to escalate beyond CSS to Motion

Use Motion only when you need:
- Gestures: drag, hover/tap with physics, pan
- Scroll-linked values (`useScroll` + `useTransform`), not just "fade in on scroll" (which `whileInView` handles simply)
- Layout animations (`layout`, `layoutId`) — FLIP-style repositioning or shared element transitions
- `AnimatePresence` exit animations (unmount transitions)
- SVG path drawing/morphing

If it's just a hover color/scale change or a simple fade, a CSS `transition` class is lighter and just as smooth — don't reach for Motion by default.

## Installation

```bash
pnpm add motion
```

Current stable: `motion@12.x` (same API as `framer-motion@12.x`). Import path is `motion/react` (not `framer-motion`) in new code.

## Bundle-size tiers (pick the smallest that covers the need)

| Tier | Import | Size | Use for |
|---|---|---|---|
| CSS only | — | 0KB | hover/tap color, opacity, simple transitions |
| `useAnimate` mini | `motion/mini` | ~2.3KB | one-off imperative animation, no gestures |
| `LazyMotion` + `m` | `domAnimation` features | ~4.6KB | most UI: hover/tap/presence, no drag/layout |
| Full `motion` | `motion/react` | ~34KB | drag, layout/shared-element, scroll-linked values |

Default to the `LazyMotion` + `m` pattern for general UI work unless drag or layout animation is specifically needed.

```tsx
import { LazyMotion, domAnimation, m } from "motion/react"

<LazyMotion features={domAnimation}>
  <m.button
    whileTap={{ scale: 0.97 }}
    whileHover={{ scale: 1.02 }}
    transition={{ duration: 0.15, ease: "easeOut" }}
  >
    Save
  </m.button>
</LazyMotion>
```

## Core patterns (restrained defaults)

### Subtle mount/reveal
```tsx
<m.div
  initial={{ opacity: 0, y: 12 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.2, ease: "easeOut" }}
>
  Content
</m.div>
```

### Exit animation (AnimatePresence) — must stay mounted, children need unique `key`
```tsx
import { AnimatePresence } from "motion/react"

<AnimatePresence>
  {isOpen && (
    <m.div
      key="panel"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18 }}
    >
      Panel content
    </m.div>
  )}
</AnimatePresence>
```
Common mistake: wrapping `AnimatePresence` itself in the conditional — it must stay mounted; the conditional goes inside as the child.

### Scroll reveal (simple — use `whileInView`, not `useScroll` unless scroll-linking)
```tsx
<m.div
  initial={{ opacity: 0, y: 16 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true, margin: "-80px" }}
  transition={{ duration: 0.25, ease: "easeOut" }}
>
  Section content
</m.div>
```

### Layout transitions (shared element / expand-collapse)
```tsx
<m.div layout transition={{ duration: 0.25, ease: "easeOut" }}>
  {isExpanded ? <FullContent /> : <Summary />}
</m.div>
```

### Reduced motion — always include at the root
```tsx
import { MotionConfig } from "motion/react"

<MotionConfig reducedMotion="user">
  <App />
</MotionConfig>
```

## Next.js integration

Motion components must be Client Components. Preferred pattern — isolate the client boundary instead of marking whole pages `"use client"`:

```tsx
// components/motion-client.tsx
"use client"
import * as motion from "motion/react-client"
export { motion }
```
```tsx
// app/page.tsx (stays a Server Component)
import { motion } from "@/components/motion-client"
```

## Tailwind

Let Tailwind own static styles, Motion own animated ones. **Remove `transition-*` classes from any element also driven by Motion** — the two systems fight and cause stutter.

```tsx
// ❌ conflicts
<m.div className="transition-all duration-300" animate={{ x: 100 }} />
// ✅
<m.div className="rounded-lg bg-blue-600" animate={{ x: 100 }} transition={{ duration: 0.2 }} />
```

## Performance checklist

- Animate `transform`/`opacity` only where possible (GPU-accelerated); avoid animating `width`/`height`/`top`/`left` directly — use `layout` instead.
- Large lists (50+ animated items): virtualize with `react-window`/`@tanstack/react-virtual` rather than animating every row.
- Use `layoutScroll` on scrollable containers with `layout` children; use `layoutRoot` inside `position: fixed` ancestors — otherwise layout math breaks.
- Don't nest `layoutId` inside `AnimatePresence` without a `LayoutGroup` wrapper — unmount can fail silently.

## Known gotchas quick-reference

| Symptom | Cause | Fix |
|---|---|---|
| Exit animation doesn't play | `AnimatePresence` unmounted by the condition | Move condition inside `AnimatePresence`, keep unique `key` |
| Stutter / animation ignored | Tailwind `transition-*` on a Motion element | Remove the Tailwind transition class |
| "motion is not defined" / SSR error in Next.js | Missing `"use client"` | Add directive or use the client-wrapper pattern above |
| Layout animation broken in scrollable div | Missing `layoutScroll` | Add `layoutScroll` to the scroll container |
| Layout animation broken in `position: fixed` | Missing `layoutRoot` | Add `layoutRoot` to the fixed ancestor |
| Reorder component glitches in Next.js | Known incompatibility with Next.js routing | Avoid `Reorder`; build custom drag-reorder instead |

