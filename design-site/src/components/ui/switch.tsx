// Switch (shadcn wrapper over @radix-ui/react-switch). min: L3. Bundle line 1436.
// Radix internals in 1435–1436 (oA Root, lA Thumb, pA/G3 aliases) are library code.
import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch"; // pA = Root, G3 = Thumb
import { cn } from "@/lib/utils"; // min: E

// min: L3
export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-pill border-2 border-transparent transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-accent data-[state=unchecked]:bg-surface-3 data-[state=unchecked]:shadow-[inset_0_0_0_1px_rgb(var(--line-strong))]",
      className,
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb className="pointer-events-none block h-5 w-5 rounded-pill bg-txt shadow-raised transition-transform duration ease data-[state=checked]:translate-x-5 data-[state=checked]:bg-accent-foreground data-[state=unchecked]:translate-x-0" />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;
