"use client";

import type { DataSufficiency } from "@/types/friction";
import {
  classifyRisk,
  getRiskClassificationColor,
} from "@/lib/risk";

interface RiskMeterProps {
  score: number;
  dataSufficiency?: DataSufficiency;
}

const ARC_RADIUS = 104;
const ARC_LENGTH = Math.PI * ARC_RADIUS;

export default function RiskMeter({
  score,
  dataSufficiency = "Sufficient",
}: RiskMeterProps) {
  const isInsufficient = dataSufficiency === "Insufficient";
  const safeScore = isInsufficient
    ? 0
    : Math.max(0, Math.min(100, Math.round(score)));
  const classification = classifyRisk(safeScore, dataSufficiency);
  const color = getRiskClassificationColor(classification);
  const dashOffset = ARC_LENGTH * (1 - safeScore / 100);

  return (
    <div className="flex flex-col items-center py-2">
      <svg
        viewBox="0 0 260 155"
        className="w-full max-w-[260px]"
        role="img"
        aria-label={
          isInsufficient
            ? "Insufficient behavioral data for risk assessment"
            : `Estimated risk score ${safeScore} out of 100 (${classification} risk)`
        }
      >
        <path
          d="M26 130 A104 104 0 0 1 234 130"
          fill="none"
          stroke="var(--track)"
          strokeWidth="14"
          strokeLinecap="butt"
        />

        {!isInsufficient && (
          <path
            d="M26 130 A104 104 0 0 1 234 130"
            fill="none"
            stroke={color}
            strokeWidth="14"
            strokeLinecap="butt"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 0.35s ease" }}
          />
        )}

        <text
          x="130"
          y="102"
          textAnchor="middle"
          fontSize={isInsufficient ? "24" : "38"}
          fontWeight="600"
          fill="currentColor"
        >
          {isInsufficient ? "N/A" : safeScore}
        </text>

        <text
          x="130"
          y="122"
          textAnchor="middle"
          fontSize="10"
          fontWeight="500"
          fill="var(--muted)"
        >
          {isInsufficient
            ? "INSUFFICIENT SIGNALS"
            : "ESTIMATED RISK / 100"}
        </text>

        <text
          x="26"
          y="149"
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted)"
        >
          0
        </text>

        <text
          x="234"
          y="149"
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted)"
        >
          100
        </text>
      </svg>

      <div className="mt-2 flex flex-col items-center gap-1 text-center">
        <span
          className="rounded-[6px] border px-2.5 py-1 text-xs font-semibold"
          style={{
            color,
            borderColor: `${color}40`,
            background: `${color}12`,
          }}
        >
          {classification === "Insufficient Data"
            ? "Insufficient Data"
            : `${classification} Risk`}
        </span>
        <p className="text-muted text-[11px]">
          {isInsufficient
            ? "Too few non-null behavioral signals to produce a reliable estimate."
            : "AI-estimated risk indicator, not a validated abandonment probability."}
        </p>
      </div>
    </div>
  );
}
