# Currency Component & Saudi Riyal Symbol

## File Location
- **Component**: `app/_components/ui/currency/Currency.tsx`
- **Exported Symbols**: `Currency`, `SaudiRiyalSymbol`
- **Types**: `types/ui` (`CurrencyProps`)
- **Docs Demo**: `app/_components/docs/demos/CurrencyDemo.tsx`

## Overview
A unified currency display component providing compliance with the official Saudi Central Bank (SAMA 2025) Saudi Riyal currency symbol. Prevents manual font or text hacks by rendering the exact SVG vector glyph alongside prices. Also supports USD, EUR, and localized EGP.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `code` | `string` | `"SAR"` | Currency code (`SAR`, `USD`, `EUR`, `EGP`) |
| `className` | `string` | `undefined` | Additional styles for the glyph wrapper |

## Usage Example
```tsx
import { Currency } from "@/app/_components/ui/currency/Currency";

export function PriceTag({ amount, currency = "SAR" }: { amount: number; currency?: string }) {
  return (
    <div className="flex items-center gap-1 text-lg font-bold">
      <span>{amount.toLocaleString()}</span>
      <Currency code={currency} />
    </div>
  );
}
```

