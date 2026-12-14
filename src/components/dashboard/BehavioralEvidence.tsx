"use client";

import type { DataSufficiency } from "@/types/friction";

interface BehavioralEvidenceProps {
  evidence: string[];
  dataSufficiency?: DataSufficiency;
}

const SUFFICIENCY_STYLES: Record<DataSufficiency, string> = {
  Sufficient:
    "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Partial:
    "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Insufficient:
    "border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400",
};

export default function BehavioralEvidence({
  evidence,
  dataSufficiency = "Sufficient",
}: BehavioralEvidenceProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted text-[11px] font-semibold tracking-wider uppercase">
          Supporting behavioral evidence
        </p>
        <span
          className={`rounded-[6px] border px-2 py-0.5 text-[11px] font-medium ${SUFFICIENCY_STYLES[dataSufficiency]}`}
        >
          Data sufficiency: {dataSufficiency}
        </span>
      </div>

      {evidence.length > 0 ? (
        <ul className="text-muted space-y-1 text-xs leading-5">
          {evidence.map((item, index) => (
            <li key={index}>• {item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted text-xs italic">
          No specific behavioral friction evidence recorded for this
          session.
        </p>
      )}
    </div>
  );
}
