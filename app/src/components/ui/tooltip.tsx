// Tooltip (shadcn wrapper over @radix-ui/react-tooltip). Bundle line 1448.
// min: F6 = TooltipProvider alias (O6), Y6 = TooltipContent. Radix internals (e5, C6, n5, t5…) are library.
// Note: only Provider and Content wrappers exist in the bundle; Root/Trigger are used directly from radix elsewhere (if at all).
import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils"; // min: E

// min: F6
export const TooltipProvider = TooltipPrimitive.Provider;

// min: Y6
export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        "z-50 max-w-xs overflow-hidden rounded-sm bg-pop px-3 py-2 text-sm text-txt shadow-pop animate-in fade-in-0",
        className,
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;
