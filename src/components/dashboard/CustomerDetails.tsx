"use client";

import type { Customer } from "@/types/analysis";
import { formatFrictionLabel } from "@/lib/friction";
import { getRiskClassificationColor } from "@/lib/risk";
import { formatCurrency, formatNumber } from "@/lib/utils";
import RiskMeter from "./RiskMeter";
import BehavioralEvidence from "./BehavioralEvidence";

interface CustomerDetailsProps {
  customers: Customer[];
  selectedCustomer: Customer;
  onSelectSessionKey: (sessionKey: string) => void;
}

export default function CustomerDetails({
  customers,
  selectedCustomer,
  onSelectSessionKey,
}: CustomerDetailsProps) {
  const details = selectedCustomer.frictionDetails ?? [];

  return (
    <div className="dashboard-grid">
      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            Individual risk assessment
          </h2>
          <span className="text-muted text-xs">
            {selectedCustomer.id}
            {selectedCustomer.sessionId
              ? ` · ${selectedCustomer.sessionId}`
              : ""}
          </span>
        </div>

        <div className="mt-4">
          <label
            htmlFor="risk-session-select"
            className="text-muted mb-1.5 block text-xs font-medium"
          >
            Select customer session
          </label>
          <select
            id="risk-session-select"
            className="enterprise-input text-xs"
            value={selectedCustomer.sessionId ?? selectedCustomer.id}
            onChange={(event) =>
              onSelectSessionKey(event.target.value)
            }
          >
            {customers.map((customer, index) => {
              const key = customer.sessionId ?? customer.id;
              return (
                <option
                  key={`${customer.id}-${key}-${index}`}
                  value={key}
                >
                  {customer.id}
                  {customer.sessionId
                    ? ` · ${customer.sessionId}`
                    : ""}
                </option>
              );
            })}
          </select>
        </div>

        <div className="mt-5">
          <RiskMeter
            score={selectedCustomer.riskScore}
            dataSufficiency={selectedCustomer.dataSufficiency}
          />

          {selectedCustomer.mlProbability !== undefined && (
            <div className="surface-subtle mt-4 grid grid-cols-3 gap-2 p-3 text-xs">
              <div>
                <p className="text-muted text-[11px]">ML Prediction</p>
                <p className="mt-0.5 font-semibold">
                  {selectedCustomer.mlPredictedClass === 1
                    ? "Abandoned (1)"
                    : "Completed (0)"}
                </p>
              </div>
              <div>
                <p className="text-muted text-[11px]">Probability</p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {(selectedCustomer.mlProbability * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-muted text-[11px]">Model</p>
                <p className="mt-0.5 font-mono text-[11px]">
                  {selectedCustomer.mlModelVersion ?? "rf-v1.0.0-onnx"}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card p-5">
        <div>
          <h2 className="text-sm font-semibold">
            Session intelligence
          </h2>
          <p className="text-muted mt-0.5 text-xs">
            {selectedCustomer.id}
            {selectedCustomer.sessionId
              ? ` · Session ${selectedCustomer.sessionId}`
              : ""}
          </p>
        </div>

        {/* BEHAVIORAL METRICS */}
        <div className="border-divider mt-4 grid grid-cols-2 divide-y border-y py-3 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="py-1.5 sm:py-0 sm:pr-3">
            <p className="text-muted text-[11px]">Cart value</p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {selectedCustomer.cartValue !== null
                ? formatCurrency(selectedCustomer.cartValue)
                : "Unknown"}
            </p>
          </div>
          <div className="py-1.5 sm:px-3 sm:py-0">
            <p className="text-muted text-[11px]">Payment failures</p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {selectedCustomer.paymentFailures !== null
                ? selectedCustomer.paymentFailures
                : "Unknown"}
            </p>
          </div>
          <div className="py-1.5 sm:px-3 sm:py-0">
            <p className="text-muted text-[11px]">
              Checkout attempts
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {selectedCustomer.checkoutAttempts !== null
                ? selectedCustomer.checkoutAttempts
                : "Unknown"}
            </p>
          </div>
          <div className="py-1.5 sm:pl-3 sm:py-0">
            <p className="text-muted text-[11px]">
              Checkout duration
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {selectedCustomer.checkoutDuration !== undefined &&
              selectedCustomer.checkoutDuration !== null
                ? `${formatNumber(selectedCustomer.checkoutDuration)} sec`
                : "Unknown"}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* PRIMARY & ADDITIONAL FRICTION WITH SEVERITY */}
          <div>
            <p className="text-muted text-[11px] font-semibold tracking-wider uppercase">
              Detected friction points
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {details.length > 0 ? (
                details.map((item, index) => {
                  const color = getRiskClassificationColor(
                    item.severity
                  );
                  return (
                    <span
                      key={`${item.category}-${index}`}
                      className="inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-0.5 text-xs font-medium"
                      style={{
                        color,
                        borderColor: `${color}40`,
                        background: `${color}12`,
                      }}
                    >
                      <span>
                        {formatFrictionLabel(item.category)}
                      </span>
                      <span className="opacity-75">
                        ({item.severity})
                      </span>
                    </span>
                  );
                })
              ) : (
                <span className="rounded-[6px] border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]">
                  {selectedCustomer.friction}
                </span>
              )}
            </div>
          </div>

          {selectedCustomer.rootCause && (
            <div>
              <p className="text-muted text-[11px] font-semibold tracking-wider uppercase">
                Likely root cause
              </p>
              <p className="mt-1 text-xs leading-5">
                {selectedCustomer.rootCause}
              </p>
            </div>
          )}

          <div>
            <p className="text-muted text-[11px] font-semibold tracking-wider uppercase">
              AI behavior explanation
            </p>
            <p className="text-muted mt-1 text-xs leading-5">
              {selectedCustomer.explanation}
            </p>
          </div>

          <BehavioralEvidence
            evidence={selectedCustomer.evidence ?? []}
            dataSufficiency={selectedCustomer.dataSufficiency}
          />

          <div className="surface-subtle p-3.5">
            <p className="text-xs font-semibold">
              Recommended recovery actions
            </p>
            <ol className="mt-2 space-y-1 text-xs leading-5">
              {(selectedCustomer.recoverySuggestions &&
              selectedCustomer.recoverySuggestions.length > 0
                ? selectedCustomer.recoverySuggestions
                : [selectedCustomer.recovery]
              ).map((suggestion, index) => (
                <li key={index} className="flex gap-2">
                  <span className="text-muted w-4 shrink-0 tabular-nums">
                    {index + 1}.
                  </span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
