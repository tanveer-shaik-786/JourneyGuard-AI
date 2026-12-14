"use client";

import { useState, useMemo } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import { FRICTION_CATEGORIES } from "@/types/friction";
import {
  RECOVERY_ACTION_STATUSES,
  RECOVERY_PRIORITY_TIERS,
  type RecoveryActionStatusType,
  type RecoveryCandidate,
} from "@/types/recovery";
import { formatFrictionLabel } from "@/lib/friction";
import { getRecoveryPriorityColor } from "@/lib/priority";
import { formatCurrency, formatNumber } from "@/lib/utils";
import RecoveryActionStatus from "./RecoveryActionStatus";

interface RecoveryTableProps {
  candidates: RecoveryCandidate[];
  selectedSessionId: string;
  onSelectCandidate: (candidate: RecoveryCandidate) => void;
  onUpdateStatus: (
    sessionId: string,
    status: RecoveryActionStatusType
  ) => void;
}

const PAGE_SIZE = 8;

type RecoverySortField = "priorityScore" | "riskScore";
type SortDirection = "desc" | "asc";

export default function RecoveryTable({
  candidates,
  selectedSessionId,
  onSelectCandidate,
  onUpdateStatus,
}: RecoveryTableProps) {
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [frictionFilter, setFrictionFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortField, setSortField] =
    useState<RecoverySortField>("priorityScore");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = search.toLowerCase();

    return candidates
      .filter((candidate) => {
        const matchesSearch =
          candidate.customerId.toLowerCase().includes(query) ||
          candidate.sessionId.toLowerCase().includes(query) ||
          candidate.primaryFrictionLabel
            .toLowerCase()
            .includes(query) ||
          candidate.primaryAction.toLowerCase().includes(query);

        const matchesPriority =
          priorityFilter === "All" ||
          candidate.recoveryPriority === priorityFilter;

        const matchesFriction =
          frictionFilter === "All" ||
          candidate.primaryFriction === frictionFilter ||
          candidate.frictionPoints.includes(
            frictionFilter as (typeof FRICTION_CATEGORIES)[number]
          );

        const matchesStatus =
          statusFilter === "All" ||
          candidate.actionStatus === statusFilter;

        return (
          matchesSearch &&
          matchesPriority &&
          matchesFriction &&
          matchesStatus
        );
      })
      .sort((a, b) => {
        const diff =
          sortField === "priorityScore"
            ? a.priorityScore - b.priorityScore
            : a.riskScore - b.riskScore;
        return sortDir === "desc" ? -diff : diff;
      });
  }, [
    candidates,
    search,
    priorityFilter,
    frictionFilter,
    statusFilter,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function toggleSort(field: RecoverySortField) {
    if (sortField === field) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
    setPage(1);
  }

  return (
    <section className="surface-card min-w-0 overflow-hidden">
      <div className="border-divider flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">
            Prioritized recovery queue
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Select a session to inspect structured recovery
            recommendations and manage local action statuses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="text-muted absolute left-3 top-2.5"
            />
            <input
              className="enterprise-input pl-8 text-xs"
              placeholder="Search customer, session, action..."
              aria-label="Search recovery candidates"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="enterprise-input w-auto text-xs"
            aria-label="Filter by recovery priority"
            value={priorityFilter}
            onChange={(event) => {
              setPriorityFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="All">All priorities</option>
            {RECOVERY_PRIORITY_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>

          <select
            className="enterprise-input w-auto text-xs"
            aria-label="Filter by friction category"
            value={frictionFilter}
            onChange={(event) => {
              setFrictionFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="All">All frictions</option>
            {FRICTION_CATEGORIES.filter(
              (category) => category !== "NO_MAJOR_FRICTION"
            ).map((category) => (
              <option key={category} value={category}>
                {formatFrictionLabel(category)}
              </option>
            ))}
          </select>

          <select
            className="enterprise-input w-auto text-xs"
            aria-label="Filter by local action status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="All">All statuses</option>
            {RECOVERY_ACTION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer / Session</th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort("priorityScore")}
                  className="inline-flex items-center gap-1 font-medium hover:text-[var(--foreground)]"
                >
                  Priority
                  <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort("riskScore")}
                  className="inline-flex items-center gap-1 font-medium hover:text-[var(--foreground)]"
                >
                  Risk score
                  <ArrowUpDown size={12} />
                </button>
              </th>
              <th>Cart value</th>
              <th>Detected friction</th>
              <th>Recommended action</th>
              <th>Local status</th>
            </tr>
          </thead>

          <tbody>
            {visible.map((candidate) => {
              const priorityColor = getRecoveryPriorityColor(
                candidate.recoveryPriority
              );
              const isSelected =
                candidate.sessionId === selectedSessionId;

              return (
                <tr
                  key={candidate.sessionId}
                  className={
                    isSelected ? "bg-[var(--surface-subtle)]" : ""
                  }
                >
                  <td>
                    <button
                      type="button"
                      onClick={() => onSelectCandidate(candidate)}
                      className="text-accent font-medium hover:underline"
                    >
                      {candidate.customerId}
                    </button>
                    <span className="text-muted ml-2 text-xs">
                      {candidate.sessionId}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          color: priorityColor,
                          borderColor: `${priorityColor}40`,
                          background: `${priorityColor}12`,
                        }}
                      >
                        {candidate.recoveryPriority}
                      </span>
                      <span className="text-muted text-xs tabular-nums">
                        {candidate.priorityScore}
                      </span>
                    </div>
                  </td>
                  <td className="tabular-nums font-medium">
                    {candidate.riskScore}/100
                  </td>
                  <td className="tabular-nums">
                    {candidate.cartValue !== null
                      ? formatCurrency(candidate.cartValue)
                      : "Unknown"}
                  </td>
                  <td>{candidate.primaryFrictionLabel}</td>
                  <td
                    className="max-w-[260px] truncate"
                    title={candidate.primaryAction}
                  >
                    {candidate.primaryAction}
                  </td>
                  <td>
                    <RecoveryActionStatus
                      compact
                      status={candidate.actionStatus}
                      onChange={(nextStatus) =>
                        onUpdateStatus(candidate.sessionId, nextStatus)
                      }
                    />
                  </td>
                </tr>
              );
            })}

            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="text-muted py-8 text-center text-xs"
                >
                  No eligible recovery candidates match the current
                  filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="border-divider flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
        <p className="text-muted text-xs">
          {formatNumber(filtered.length)} eligible session(s)
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary px-2.5 py-1.5"
            aria-label="Previous recovery page"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={14} />
          </button>

          <span className="text-muted px-1 text-xs tabular-nums">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            className="btn-secondary px-2.5 py-1.5"
            aria-label="Next recovery page"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
