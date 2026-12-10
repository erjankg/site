// App-wide sonner Toaster config (unstyled, own classes). min: ay. Bundle line 1449.
// Sonner library itself is bundle lines ~1355–1363 (l3 = Toaster) — not recovered.
import { Toaster } from "sonner"; // min: l3

// min: ay
export function AppToaster() {
  return (
    <Toaster
      position="bottom-right"
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "surface flex w-[min(360px,calc(100vw-32px))] items-start gap-3 rounded-lg border border-line-strong p-4 text-base text-txt shadow-pop",
          success: "[&_[data-icon]]:text-good",
          error: "[&_[data-icon]]:text-bad",
          info: "[&_[data-icon]]:text-txt-2",
          title: "font-medium",
          description: "text-sm text-txt-2",
          actionButton:
            "ml-auto h-9 shrink-0 rounded-sm bg-accent px-3 text-sm font-medium text-accent-foreground",
          icon: "mt-0.5",
        },
      }}
    />
  );
}
