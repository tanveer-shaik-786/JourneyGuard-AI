"use client";

import { useState } from "react";
import Link from "next/link";
import { useAnalysis } from "@/hooks/useAnalysis";
import CustomerDetails from "@/components/dashboard/CustomerDetails";
import CustomerTable from "@/components/dashboard/CustomerTable";
import styles from "./page.module.css";

export default function JourneysPage() {
  const { result: analysis } = useAnalysis();
  const [selectedSessionKey, setSelectedSessionKey] = useState("");

  if (!analysis || analysis.customers.length === 0) {
    return (
      <section className={styles.emptyCard}>
        <h2 className={styles.emptyTitle}>No analyzed sessions</h2>
        <p className={styles.emptyText}>
          Run a hybrid ML and Gemini analysis on Upload &amp; Analyze or
          reopen a snapshot from Analysis History.
        </p>
        <div className="mt-4">
          <Link href="/upload" className="btn-primary">
            Go to Upload &amp; Analyze
          </Link>
        </div>
      </section>
    );
  }

  const customers = analysis.customers;
  const selectedCustomer =
    customers.find(
      (customer) =>
        (customer.sessionId ?? customer.id) === selectedSessionKey
    ) || customers[0];

  return (
    <div className={styles.wrapper}>
      <CustomerDetails
        customers={customers}
        selectedCustomer={selectedCustomer}
        onSelectSessionKey={setSelectedSessionKey}
      />

      <CustomerTable
        customers={customers}
        onSelectCustomer={(customer) =>
          setSelectedSessionKey(customer.sessionId ?? customer.id)
        }
      />
    </div>
  );
}
