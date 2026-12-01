import React from "react";
import { ShieldCheck } from "lucide-react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F6B5E] to-[#4D8B7A] text-white shadow-sm">
        <ShieldCheck className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-base font-extrabold tracking-tight text-foreground">
            Claim<span className="text-[#E05A47]">Shield</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Fraud Risk Triage
          </span>
        </div>
      )}
    </div>
  );
}
