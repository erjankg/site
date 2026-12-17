// Two-slot filter bar: roles (left) + control fixed 400px (right on lg). min: p5. Bundle line 1451.
import * as React from "react";

// min: p5
export function FilterBar({ roles, control, inline }: { roles: React.ReactNode; control: React.ReactNode; inline?: boolean }) {
  if (inline)
    return (
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{roles}</div>
        <div className="shrink-0">{control}</div>
      </div>
    );
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center">
      {roles}
      <div className="flex h-11 items-center">{control}</div>
    </div>
  );
}
