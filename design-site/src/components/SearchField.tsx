// Search input with icon, clear button and "/" shortcut hint. min: Jt. Bundle line 1434.
import * as React from "react";
import { Search, X } from "lucide-react"; // min: $2, In
import { cn } from "@/lib/utils"; // min: E
import { Input } from "@/components/ui/input"; // min: tA

interface SearchFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onValueChange: (v: string) => void;
  label: string;
  shortcut?: string;
}

// min: Jt
export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ value, onValueChange, label, shortcut = "/", className, id, ...props }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? autoId;
    return (
      <div className={cn("relative", className)}>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-txt-3"
        />
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <Input
          ref={ref}
          id={inputId}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && value) {
              e.stopPropagation();
              onValueChange("");
            }
          }}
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
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-sm border border-line-strong px-1.5 text-xs text-txt-3 lg:block"
          >
            {shortcut}
          </kbd>
        )}
      </div>
    );
  },
);
SearchField.displayName = "SearchField";
