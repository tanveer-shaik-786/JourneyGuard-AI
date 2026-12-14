"use client";

import {
  RECOVERY_ACTION_STATUSES,
  type RecoveryActionStatusType,
} from "@/types/recovery";

interface RecoveryActionStatusProps {
  status: RecoveryActionStatusType;
  onChange: (nextStatus: RecoveryActionStatusType) => void;
  compact?: boolean;
}

const STATUS_COLORS: Record<RecoveryActionStatusType, string> = {
  Suggested: "#64748b",
  "Under review": "#d97706",
  "Approved for action": "#059669",
  Dismissed: "#94a3b8",
};

export default function RecoveryActionStatus({
  status,
  onChange,
  compact = false,
}: RecoveryActionStatusProps) {
  const color = STATUS_COLORS[status];

  return (
    <div className={compact ? "inline-flex items-center" : "space-y-1.5"}>
      <select
        aria-label="Local recovery action status"
        value={status}
        onChange={(event) =>
          onChange(event.target.value as RecoveryActionStatusType)
        }
        className="enterprise-input w-auto text-xs font-medium"
        style={{
          color,
          borderColor: `${color}55`,
        }}
      >
        {RECOVERY_ACTION_STATUSES.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      {!compact && (
        <p className="text-muted text-[11px]">
          Local prototype workflow state only; no external messages are
          sent.
        </p>
      )}
    </div>
  );
}
