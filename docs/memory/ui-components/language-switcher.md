# LanguageSwitcher Component

## File Location
- **Component**: `app/_components/ui/language-switcher/LanguageSwitcher.tsx`
- **Types**: `types/ui` (`LanguageSwitcherProps`)
- **Server Action**: `app/actions/locale.actions.ts` (`setLocale`)
- **Constants**: `app/constants/locale.ts` (`Locale`, `locales`)
- **Docs Demo**: `app/_components/docs/demos/LanguageSwitcherDemo.tsx`

## Overview
An interactive language selector supporting English (`en`) and Arabic (`ar`). When the user selects a language, it invokes the `setLocale` server action to persist the selection in the `locale` HTTP cookie and reloads the page with the appropriate LTR or RTL layout and translations.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `className` | `string` | `undefined` | Custom classes for the trigger button |
| `open` | `boolean` | `undefined` | Controlled dropdown open state |
| `onOpenChange` | `(open: boolean) => void` | `undefined` | Open state change callback |

## Usage Example
```tsx
import { LanguageSwitcher } from "@/app/_components/ui/language-switcher";

export function Navbar() {
  return (
    <nav className="flex justify-between items-center px-6 py-4">
      <Logo />
      <LanguageSwitcher />
    </nav>
  );
}
```

