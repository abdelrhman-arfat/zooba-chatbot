# Frontend Development Guidelines

## Required Skills

Before implementing features, follow these project skills:

* `skill:next-best-practices` — Follow modern Next.js architecture and rendering strategies.
* `skill:vercel-react-best-practices` — Follow React and Vercel recommended best practices.
* `skill:motion-react` — Build performant, meaningful animations using Motion.

These skills should guide implementation decisions throughout the project.

---

# Next.js Architecture

Always choose the most appropriate rendering strategy instead of defaulting to Client Components.

Prefer:

* **Static Rendering (SSG)** for static pages.
* **ISR** when content changes periodically.
* **SSR** only when data must be generated per request.
* **Server Components** by default.
* **Client Components** only when browser APIs, event handlers, animations requiring the client, or client-side state are necessary.

Minimize JavaScript sent to the browser.

Keep server-side logic on the server whenever possible.

---

# Internationalization

This project uses **next-intl**.

Rules:

* Never hardcode user-facing text.
* Every visible string must come from:

```text
messages/{locale}.json
```

This includes:

* Titles
* Headings
* Buttons
* Labels
* Placeholders
* Navigation
* Empty states
* Dialogs
* Toasts
* Validation messages
* Error messages

if u not found the key add it on the all lang.json file but fous on the keys have

Only API data and user-generated content may remain dynamic.

---

# Component Architecture

Components should be:

* Small
* Reusable
* Focused on a single responsibility
* Easy to test
* Easy to maintain

If a component becomes too large or handles multiple concerns, split it into smaller components.

Extract shared logic into:

* Custom Hooks
* Utility functions
* Shared components

Avoid duplicated business logic.
---
## Forms & Validation

All forms must use the project's standard validation stack.

Required libraries:

* **React Hook Form** for form state management.
* **Zod** for schema validation.
* **@hookform/resolvers** to integrate Zod with React Hook Form.

Rules:

* Every form must define a Zod schema.
* Use the Zod schema as the single source of truth for validation.
* Infer TypeScript types from Zod whenever possible.
* Do not use custom validation logic when it can be expressed with Zod.
* Do not introduce other validation libraries.

Validation messages must be fully internationalized.

* Never hardcode validation messages.
* All validation messages must be translated using **next-intl**.
* Error messages should be retrieved from the translation files (`messages/{locale}.json`) or generated using translated message keys.

Forms should provide:

* Client-side validation.
* Accessible error messages.
* Proper loading and submitting states.
* Disabled submit buttons while submitting when appropriate.
* Clear success and error feedback using **Sonner** toast notifications when applicable.

---

# Performance

Always build with rendering performance in mind.

Prefer:

* `React.memo`
* `useMemo`
* `useCallback`
* Dynamic imports
* Lazy loading
* Custom hooks
* Code splitting

Avoid:

* Unnecessary re-renders
* Duplicated calculations
* Recreating objects/functions on every render
* Heavy computations inside JSX
* Repeated API logic

Every feature should be designed to minimize unnecessary rendering.

---

# Loading States

Never leave empty spaces while waiting for data.

Whenever content is fetched from an API:

* Display Skeleton loaders.
* Match the Skeleton layout to the final UI.
* Keep loading transitions smooth.
* Avoid layout shifts.

Use loading placeholders for:

* Cards
* Lists
* Tables
* Dashboards
* Product grids
* Booking items
* Detail pages

A polished loading experience is part of the overall user experience.

---

# Animations

This project uses **Motion** (`motion/react`).

Animations should improve the user experience, not distract from it.

Prefer subtle motion such as:

* Fade in
* Fade out
* Slide up
* Slide down
* Scale
* Layout transitions
* Page transitions
* Card reveal animations
* Modal transitions
* Smooth list appearance
* Staggered item animations
* Loading transitions

Avoid:

* Excessive movement
* Long animation durations
* Animating everything
* Animations that reduce performance

Animations should feel natural, fast, and purposeful.

---

# Accessibility & SEO

Build accessible and SEO-friendly components by default.

Whenever appropriate, include:

* Semantic HTML
* `aria-label`
* `aria-labelledby`
* `aria-describedby`
* Proper button types
* Accessible form labels
* Keyboard navigation
* Focus management
* Meaningful IDs
* Image `alt` attributes

Use semantic elements such as:

* `main`
* `section`
* `article`
* `header`
* `footer`
* `nav`

Avoid using generic `div` elements when a semantic element is more appropriate.

---

# Code Quality

Write code that is:

* Strongly typed
* Predictable
* Readable
* Reusable
* Easy to maintain

Prefer TypeScript types over `any`.

Avoid:

* Duplicate logic
* Large monolithic components
* Deep component nesting
* Magic values
* Dead code

Keep business logic separate from UI whenever appropriate.

---

# Development Philosophy

Every implementation should prioritize:

1. Correct Next.js architecture.
2. Performance.
3. Reusability.
4. Maintainability.
5. Accessibility.
6. SEO.
7. Excellent user experience.

When making implementation decisions, always choose the solution that minimizes unnecessary rendering, reduces JavaScript shipped to the client, maximizes code reuse, and follows modern Next.js and React best practices.
