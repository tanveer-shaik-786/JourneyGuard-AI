"use client";

import { useDataset } from "@/hooks/useDataset";
import { formatCurrency, formatNumber } from "@/lib/utils";

const PREVIEW_LIMIT = 10;

function UnknownCell() {
  return <span className="text-muted italic">Unknown</span>;
}

export default function DatasetPreview() {
  const { records, metadata } = useDataset();

  if (!records.length || !metadata) return null;

  const previewRows = records.slice(0, PREVIEW_LIMIT);

  return (
    <section className="surface-card overflow-hidden">
      <div className="border-divider flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold">Dataset preview</h3>
          <p className="text-muted text-xs">
            First {previewRows.length} of{" "}
            {formatNumber(records.length)} validated session records
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Customer ID</th>
              <th>Session ID</th>
              <th>Duration</th>
              <th>Viewed</th>
              <th>Cart value</th>
              <th>Pay failures</th>
              <th>Delivery</th>
              <th>Checkout tries</th>
              <th>Comparisons</th>
              <th>Feedback</th>
            </tr>
          </thead>

          <tbody>
            {previewRows.map((record) => (
              <tr key={record.session_id}>
                <td className="font-medium">{record.customer_id}</td>
                <td className="text-muted">{record.session_id}</td>
                <td>
                  {record.session_duration !== null ? (
                    `${formatNumber(record.session_duration)}s`
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.products_viewed !== null ? (
                    formatNumber(record.products_viewed)
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.cart_value !== null ? (
                    formatCurrency(record.cart_value)
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.payment_failures !== null ? (
                    <span
                      className={
                        record.payment_failures > 0
                          ? "font-medium text-red-600 dark:text-red-400"
                          : ""
                      }
                    >
                      {record.payment_failures}
                    </span>
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.delivery_charge !== null ? (
                    formatCurrency(record.delivery_charge)
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.checkout_attempts !== null ? (
                    record.checkout_attempts
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td>
                  {record.product_comparisons !== null ? (
                    record.product_comparisons
                  ) : (
                    <UnknownCell />
                  )}
                </td>
                <td
                  className="text-muted max-w-[240px] truncate"
                  title={record.customer_feedback ?? undefined}
                >
                  {record.customer_feedback ?? <UnknownCell />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
