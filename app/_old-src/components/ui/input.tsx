import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={cn(
      "flex h-11 w-full rounded-md border border-transparent bg-surface-3 px-3 text-base text-txt transition-colors duration-fast placeholder:text-txt-3 hover:border-line-strong focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    ref={ref}
    {...props}
  />
));
Input.displayName = "Input";

/* Поиск: иконка + подсказка клавиши «/» + крестик. Подсказка и крестик — абсолютные,
   места в раскладке не занимают (поле не меняет размер при вводе). */
const SearchField = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<"input">, "onChange"> & { value: string; onValueChange: (v: string) => void; label: string; shortcut?: string }
>(({ value, onValueChange, label, shortcut = "/", className, id, ...props }, ref) => {
  const autoId = React.useId();
  const inputId = id ?? autoId;
  return (
    <div className={cn("relative", className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-txt-3" />
      <label htmlFor={inputId} className="sr-only">{label}</label>
      <Input
        ref={ref}
        id={inputId}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape" && value) { e.stopPropagation(); onValueChange(""); } }}
        autoComplete="off"
        aria-keyshortcuts={shortcut}
        className="pl-10 pr-12"
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onValueChange("")}
          aria-label="Очистить поиск"
          className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-sm text-txt-3 hover:bg-surface-2 hover:text-txt"
        >
          <X className="size-4" />
        </button>
      ) : (
        <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-sm border border-line-strong px-1.5 text-xs text-txt-3 lg:block">
          {shortcut}
        </kbd>
      )}
    </div>
  );
});
SearchField.displayName = "SearchField";

export { Input, SearchField };
