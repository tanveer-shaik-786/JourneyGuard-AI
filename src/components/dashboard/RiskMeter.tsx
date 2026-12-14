"use client";

import { motion } from "framer-motion";
import { getRiskColor, getRiskLevel } from "@/lib/utils";

interface RiskMeterProps {
  score: number;
}

export default function RiskMeter({ score }: RiskMeterProps) {
  const safeScore = Math.max(0, Math.min(100, score));
  const color = getRiskColor(safeScore);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 280 180"
        className="w-full max-w-[280px]"
        role="img"
        aria-label={`Risk score ${safeScore} out of 100`}
      >
        <path
          d="M30 140 A110 110 0 0 1 250 140"
          fill="none"
          stroke="var(--track)"
          strokeWidth="18"
          strokeLinecap="round"
        />

        <motion.path
          d="M30 140 A110 110 0 0 1 250 140"
          fill="none"
          stroke={color}
          strokeWidth="18"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: safeScore / 100 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{
            filter: `drop-shadow(0 0 7px ${color}50)`,
          }}
        />

        <text
          x="140"
          y="108"
          textAnchor="middle"
          fontSize="48"
          fontWeight="700"
          fill="currentColor"
        >
          {safeScore}
        </text>

        <text
          x="140"
          y="130"
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted)"
        >
          RISK SCORE / 100
        </text>

        <text
          x="30"
          y="170"
          textAnchor="middle"
          fontSize="12"
          fill="var(--muted)"
        >
          0
        </text>

        <text
          x="250"
          y="170"
          textAnchor="middle"
          fontSize="12"
          fill="var(--muted)"
        >
          100
        </text>
      </svg>

      <span
        className="rounded-full px-5 py-2 text-sm font-semibold"
        style={{
          color,
          background: `${color}18`,
        }}
      >
        {getRiskLevel(safeScore)} Risk
      </span>
    </div>
  );
}
