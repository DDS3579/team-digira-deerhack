"use client";

import { ArrowLeft, Flame } from "lucide-react";
import { getPublicLandingUrl } from "@/lib/auth/index";

interface AuthCardShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthCardShell({ title, subtitle, children }: AuthCardShellProps) {
  const landingUrl = getPublicLandingUrl();

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f4f4f2] px-4 py-8 text-[#161616]">
      <div className="mx-auto w-full max-w-md">
        <a
          href={landingUrl}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Alaichi public site
        </a>
      </div>

      <div className="mx-auto my-6 w-full max-w-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900 border border-amber-200">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-slate-900">Alaichi</p>
            <p className="text-xs text-slate-500">
              Smart Curing Intelligence &amp; Batch Assurance
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          </div>

          {children}
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950">
          Local demo account — credentials are stored in this browser. Do not use a real or reused
          password. Production deployment requires server-side authentication and API authorization.
        </div>
      </div>

      <div className="mx-auto w-full max-w-md text-center text-[11px] text-slate-500">
        Nepalese Large Black Cardamom · Decision-Support Prototype
      </div>
    </div>
  );
}
