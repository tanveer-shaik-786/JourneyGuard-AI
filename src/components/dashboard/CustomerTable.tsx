"use client";

import { useState, useMemo } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import type { Customer } from "@/types/analysis";
import { getRiskColor } from "@/lib/utils";

interface CustomerTableProps {
  customers: Customer[];
  onSelectCustomer: (customer: Customer) => void;
}

const PAGE_SIZE = 8;

export default function CustomerTable({
  customers,
  onSelectCustomer,
}: CustomerTableProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const matchesSearch =
        customer.id
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        customer.friction
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesRisk =
        filter === "All" || customer.riskLevel === filter;

      return matchesSearch && matchesRisk;
    });
  }, [customers, search, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleCustomers = filteredCustomers.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <section className="glass min-w-0 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">
            Customer-level risk analysis
          </h2>
          <p className="text-muted mt-1 text-xs">
            Select a customer to inspect their risk
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search
              size={16}
              className="text-muted absolute left-3 top-3"
            />
            <input
              className="glass-input pl-9 text-sm"
              placeholder="Search customers..."
              aria-label="Search customers"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            className="glass-input w-auto text-sm"
            aria-label="Filter by risk level"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="All">All risks</option>
            <option value="Low">Low risk</option>
            <option value="Medium">Medium risk</option>
            <option value="High">High risk</option>
            <option value="Critical">Critical risk</option>
          </select>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="customer-table">
          <thead>
            <tr>
              <th>Customer ID</th>
              <th>Detected friction</th>
              <th>Risk score</th>
              <th>Risk level</th>
              <th>Recovery action</th>
            </tr>
          </thead>

          <tbody>
            {visibleCustomers.map((customer) => {
              const color = getRiskColor(customer.riskScore);

              return (
                <tr key={customer.id}>
                  <td>
                    <button
                      onClick={() => onSelectCustomer(customer)}
                      className="text-primary font-semibold hover:underline"
                    >
                      {customer.id}
                    </button>
                  </td>
                  <td>{customer.friction}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-500/15">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${customer.riskScore}%`,
                            background: color,
                          }}
                        />
                      </div>
                      <span style={{ color }}>
                        {customer.riskScore}/100
                      </span>
                    </div>
                  </td>
                  <td>
                    <span
                      className="rounded-full px-3 py-1 text-xs font-medium"
                      style={{
                        color,
                        background: `${color}15`,
                      }}
                    >
                      {customer.riskLevel}
                    </span>
                  </td>
                  <td className="text-muted">
                    {customer.recovery}
                  </td>
                </tr>
              );
            })}

            {visibleCustomers.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="text-muted text-center"
                >
                  No matching customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted text-xs">
          {filteredCustomers.length} matching customers
        </p>

        <div className="flex items-center gap-3">
          <button
            className="glass-button"
            aria-label="Previous page"
            disabled={currentPage === 1}
            onClick={() => setPage(currentPage - 1)}
          >
            <ChevronLeft size={16} />
          </button>

          <span className="text-muted text-xs">
            {currentPage} / {totalPages}
          </span>

          <button
            className="glass-button"
            aria-label="Next page"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
