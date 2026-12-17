# SignaturePad Component

## File Location
- **Component**: `app/_components/ui/signature-pad/SignaturePad.tsx`
- **Types**: `types/ui` (`SignaturePadProps`)
- **Docs Demo**: `app/_components/docs/demos/SignaturePadDemo.tsx`

## Overview
A high-performance HTML5 `<canvas>` signature drawing pad that handles touch, pen, and pointer interactions. Automatically manages Device Pixel Ratio (DPR) to ensure crisp strokes on Retina screens, repaints previous signatures on window resize, and integrates seamlessly into React Hook Form.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string` | `undefined` | Stored PNG base64 data URL to render |
| `onChange` | `(dataUrl: string) => void` | **Required** | Fires on stroke completion with PNG data URL |
| `error` | `string` | `undefined` | Validation error message displayed beneath the canvas |
| `className` | `string` | `undefined` | Container styling |

## Usage with React Hook Form
```tsx
import { SignaturePad } from "@/app/_components/ui/signature-pad";

<SignaturePad
  value={form.watch("signature")}
  onChange={(dataUrl) => form.setValue("signature", dataUrl, { shouldValidate: true })}
  error={form.formState.errors.signature?.message}
/>
```

