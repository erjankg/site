import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* Кнопка. Нажатие БЕЗ масштабирования (scale мылит текст и даёт рывок) — см. .press в index.css.
   primary — ОДНА главная кнопка на экран (заливка акцентом). Остальное — secondary/ghost. */
const buttonVariants = cva(
  "press inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md text-base font-medium disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-foreground hover:bg-accent/90",
        primary: "bg-accent text-accent-foreground hover:bg-accent/90",
        secondary: "bg-surface-3 text-txt hover:shadow-[inset_0_0_0_1px_var(--c-line-strong)]",
        outline: "border border-line-strong bg-transparent text-txt hover:bg-surface-2",
        ghost: "text-txt-2 hover:bg-surface-2 hover:text-txt",
        link: "h-auto px-0 text-txt underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 rounded-sm px-3 text-sm coarse:h-10 [--press-r:var(--r-sm)]",
        default: "h-11 px-4",
        lg: "h-12 px-5 text-md",
        icon: "h-11 w-11",
        "icon-sm": "h-9 w-9 rounded-sm [--press-r:var(--r-sm)]",
      },
    },
    defaultVariants: { variant: "secondary", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
