// Dashed empty-state box. min: bl. Bundle line 1449.
import * as React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}

// min: bl
export function EmptyState({ icon, title, hint, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
      {icon && <span className="mb-1 text-txt-3 [&_svg]:size-6">{icon}</span>}
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-txt-2">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
