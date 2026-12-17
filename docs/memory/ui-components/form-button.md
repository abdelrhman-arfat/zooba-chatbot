# FormButton Component

## File Location
- **Component**: `app/_components/ui/FormButton.tsx`
- **Related Icons**: `app/_components/ui/icons/StartIcon.tsx`
- **Types**: `types/ui` (`FormButtonProps`, `StartIconProps`)
- **Docs Demo**: `app/_components/docs/demos/FormButtonDemo.tsx`

## Overview
A form submit and action button designed to handle loading spinners, disabled states, and prevent duplicate submissions.

## Key Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `text` | `ReactNode` | **Required** | Button label or children |
| `isLoading` | `boolean` | `false` | When true, renders `loadingComponent` and disables interaction |
| `loadingComponent` | `ReactNode` | `undefined` | Spinner or loader element shown during `isLoading` |
| `isDisabled` | `boolean` | `false` | Disables button interactions |
| `onClick` | `(e: MouseEvent<HTMLButtonElement>) => void` | `undefined` | Click event handler |
| `className` | `string` | `""` | Styling overrides |

## Usage Example
```tsx
import FormButton from "@/app/_components/ui/FormButton";
import { Loader2 } from "lucide-react";

<FormButton
  text="Confirm Booking"
  isLoading={isPending}
  loadingComponent={
    <span className="flex items-center gap-2">
      <Loader2 className="animate-spin" size={16} /> Processing...
    </span>
  }
  onClick={handleBooking}
/>
```

