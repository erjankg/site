// Input (shadcn-style). min: tA. Bundle line 1434.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E

// min: tA
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-md glass-ctl border border-transparent px-3 text-base text-txt transition-colors duration-fast placeholder:text-txt-3 hover:border-line-strong focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";
