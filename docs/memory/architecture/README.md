# Next.js App Router Architecture & Standards

## 1. Rendering Boundaries
- **Server Components (RSC)**: Default for all layouts and pages to minimize client bundle size and maximize SEO.
- **Client Components (`"use client"`)**: Used only when browser events, hooks (`useState`, `useEffect`), Motion animations, or Canvas APIs (`SignaturePad`) are required.

## 2. Internationalization (`next-intl`)
- Two locales supported: English (`en`) and Arabic (`ar`).
- Cookie name: `locale` (`LOCALE_COOKIE_NAME`).
- Translation files: `messages/en.json` and `messages/ar.json`.
- Navigation and routing: Use `Link`, `useRouter`, and `usePathname` from `@/app/i18n/navigation`.

## 3. Styling & Animations
- Tailwind CSS v4 with custom tokens.
- All UI animations must use `motion` from `motion/react`.
- Never import from deprecated `framer-motion`.

## 4. API Calling Standards
- Response envelope: `{ key, msg, code, response_status, data }`.
- Source of truth is `key === "success"`. Never branch strictly on HTTP status.
- Required request headers: `Accept: application/json` and `Accept-Language: {locale}`.

