"use client";

import Link from "next/link";
import { Briefcase } from "lucide-react";

/**
 * Optional navigation link that an integrator can place inside the global
 * sidebar (`frontend/src/components/shared/AppNav.tsx`) without conflicts.
 */
export function BusinessNavLink({ className }: { className?: string }) {
  return (
    <Link
      href="/business"
      className={
        className ??
        "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      }
    >
      <Briefcase className="h-4 w-4 shrink-0" />
      <span>Business &amp; Economics</span>
    </Link>
  );
}
