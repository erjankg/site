// Floating "growth per level" tip, portaled to body; positioned imperatively by StatsTable.
// min: fy. Bundle line 1451.
import { forwardRef } from "react";
import { createPortal } from "react-dom"; // min: ra

// min: fy
export const GrowthTip = forwardRef<HTMLDivElement>(function GrowthTip(_props, ref) {
  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      aria-hidden="true"
      className="growth-tip pointer-events-none fixed left-0 top-0 z-50 max-w-[280px] rounded-md border border-line-strong px-3 py-2 text-sm leading-snug text-txt shadow-pop transition-opacity duration-fast"
      style={{ opacity: 0 }}
    />,
    document.body,
  );
});
