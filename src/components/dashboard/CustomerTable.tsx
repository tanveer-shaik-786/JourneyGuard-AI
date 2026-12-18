"use client";

import { useState, useMemo, memo } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import type { Customer } from "@/types/analysis";
import { FRICTION_CATEGORIES } from "@/types/friction";
import { formatFrictionLabel } from "@/lib/friction";
import {
  classifyRisk,
  getRiskClassificationColor,
} from "@/lib/risk";
import { formatNumber } from "@/lib/utils";

interface CustomerTableProps {
  customers: Customer[];
  onSelectCustomer: (customer: Customer) => void;
}

const PAGE_SIZE = 8;

type RiskSortOrder = "default" | "desc" | "asc";

function CustomerTable({
  customers,
  onSelectCustomer,
}: CustomerTableProps) {
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [frictionFilter, setFrictionFilter] = useState("All");
  const [sortOrder, setSortOrder] =
    useState<RiskSortOrder>("default");
  const [page, setPage] = useState(1);

  const filteredCustomers = useMemo(() => {
    const query = search.toLowerCase();

    const filtered = customers.filter((customer) => {
      const classification =
        customer.riskClassification ??
        classifyRisk(customer.riskScore, customer.dataSufficiency);

      const matchesSearch =
        customer.id.toLowerCase().includes(query) ||
        (customer.sessionId ?? "").toLowerCase().includes(query) ||
        customer.friction.toLowerCase().includes(query);

      const matchesRisk =
        riskFilter === "All" || classification === riskFilter;

      const matchesFriction =
        frictionFilter === "All" ||
        customer.primaryFriction === frictionFilter ||
        (customer.frictionPoints ?? []).includes(
          frictionFilter as (typeof FRICTION_CATEGORIES)[number]
        );

      return matchesSearch && matchesRisk && matchesFriction;
    });

    if (sortOrder === "default") return filtered;

    return [...filtered].sort((a, b) =>
      sortOrder === "desc"
        ? b.riskScore - a.riskScore
        : a.riskScore - b.riskScore
    );
  }, [customers, search, riskFilter, frictionFilter, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleCustomers = filteredCustomers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function cycleSortOrder() {
    setSortOrder((prev) =>
      prev === "default" ? "desc" : prev === "desc" ? "asc" : "default"
    );
    setPage(1);
  }

  return (
    <section className="surface-card min-w-0 overflow-hidden">
      <div className="border-divider flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">
            Customer-level risk analysis
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            Select a customer session to inspect friction evidence and
            recovery actions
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
              placeholder="Search ID, session, friction..."
              aria-label="Search customers"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="enterprise-input w-auto text-xs"
            aria-label="Filter by risk classification"
            value={riskFilter}
            onChange={(event) => {
              setRiskFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="All">All risk tiers</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
            <option value="Insufficient Data">
              Insufficient Data
            </option>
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
            <option value="All">All friction categories</option>
            {FRICTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatFrictionLabel(category)}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn-secondary"
            onClick={cycleSortOrder}
            title="Sort by risk score"
          >
            <ArrowUpDown size={13} />
            <span>
              {sortOrder === "desc"
                ? "Risk: High-Low"
                : sortOrder === "asc"
                  ? "Risk: Low-High"
                  : "Sort risk"}
            </span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer / Session</th>
              <th>Primary friction</th>
              <th>Risk score</th>
              <th>Classification</th>
              <th>Data sufficiency</th>
              <th>Recommended action</th>
            </tr>
          </thead>

          <tbody>
            {visibleCustomers.map((customer, index) => {
              const classification =
                customer.riskClassification ??
                classifyRisk(
                  customer.riskScore,
                  customer.dataSufficiency
                );
              const color =
                getRiskClassificationColor(classification);
              const isInsufficient =
                classification === "Insufficient Data";

              return (
                <tr
                  key={`${customer.id}-${customer.sessionId ?? index}`}
                >
                  <td>
                    <button
                      type="button"
                      onClick={() => onSelectCustomer(customer)}
                      className="text-accent font-medium hover:underline"
                    >
                      {customer.id}
                    </button>
                    {customer.sessionId && (
                      <span className="text-muted ml-2 text-xs">
                        {customer.sessionId}
                      </span>
                    )}
                  </td>
                  <td>
                    <span>{customer.friction}</span>
                    {customer.frictionPoints &&
                      customer.frictionPoints.length > 1 && (
                        <span className="surface-subtle text-muted ml-2 px-1.5 py-0.5 text-[11px]">
                          +{customer.frictionPoints.length - 1}
                        </span>
                      )}
                  </td>
                  <td>
                    {isInsufficient ? (
                      <span className="text-muted text-xs italic">
                        N/A
                      </span>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-14 overflow-hidden rounded-[2px] bg-[var(--track)]">
                          <div
                            className="h-full"
                            style={{
                              width: `${customer.riskScore}%`,
                              background: color,
                            }}
                          />
                        </div>
                        <span className="tabular-nums font-medium">
                          {customer.riskScore}/100
                        </span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className="rounded-[6px] border px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        color,
                        borderColor: `${color}40`,
                        background: `${color}12`,
                      }}
                    >
                      {classification}
                    </span>
                  </td>
                  <td className="text-muted text-xs">
                    {customer.dataSufficiency ?? "Sufficient"}
                  </td>
                  <td
                    className="text-muted max-w-[280px] truncate"
                    title={customer.recovery}
                  >
                    {customer.recovery}
                  </td>
                </tr>
              );
            })}

            {visibleCustomers.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted py-8 text-center text-xs"
                >
                  No matching customer sessions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="border-divider flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
        <p className="text-muted text-xs">
          {formatNumber(filteredCustomers.length)} matching session(s)
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary px-2.5 py-1.5"
            aria-label="Previous page"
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
            aria-label="Next page"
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

export default memo(CustomerTable);
