"use client";

import { SlidersHorizontal } from "lucide-react";
import {
  ALL_RISK_FILTERS,
  REPORT_SECTION_DEFINITIONS,
} from "@/lib/report-templates";
import type { RiskClassification } from "@/types/analysis";
import type { ReportOptions, ReportSectionId } from "@/types/report";
import styles from "./ReportCustomizer.module.css";

interface ReportCustomizerProps {
  options: ReportOptions;
  onChange: (updater: (prev: ReportOptions) => ReportOptions) => void;
}

const SECTION_IDS: ReportSectionId[] = [
  "executive_summary",
  "financial_risk",
  "risk_analysis",
  "friction_analysis",
  "customer_details",
  "recovery_strategy",
  "ml_evaluation",
  "methodology_limitations",
];

export default function ReportCustomizer({
  options,
  onChange,
}: ReportCustomizerProps) {
  function toggleSection(id: ReportSectionId) {
    onChange((prev) => {
      const exists = prev.includedSections.includes(id);
      const nextSections = exists
        ? prev.includedSections.filter((s) => s !== id)
        : [...prev.includedSections, id];

      return {
        ...prev,
        includedSections: nextSections,
        includeCustomerDetails:
          id === "customer_details" ? !exists : prev.includeCustomerDetails,
        includeMlMetrics:
          id === "ml_evaluation" ? !exists : prev.includeMlMetrics,
        includeRecoveryRecommendations:
          id === "recovery_strategy"
            ? !exists
            : prev.includeRecoveryRecommendations,
      };
    });
  }

  function toggleRiskFilter(level: RiskClassification) {
    onChange((prev) => {
      const exists = prev.riskFilters.includes(level);
      const next = exists
        ? prev.riskFilters.filter((item) => item !== level)
        : [...prev.riskFilters, level];
      return {
        ...prev,
        riskFilters: next.length > 0 ? next : [level],
      };
    });
  }

  return (
    <section className={`surface-card ${styles.card}`}>
      <div className={styles.header}>
        <SlidersHorizontal size={16} className={styles.headerIcon} />
        <div>
          <h3 className={styles.title}>2. Customize Report Content</h3>
          <p className={styles.subtitle}>
            Configure title, included sections, risk classification
            filters, and visual options.
          </p>
        </div>
      </div>

      <div className={styles.grid}>
        <div className={styles.fieldGroup}>
          <label htmlFor="report-title-input" className={styles.label}>
            Report title
          </label>
          <input
            id="report-title-input"
            type="text"
            className="enterprise-input"
            value={options.customTitle}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                customTitle: e.target.value,
              }))
            }
            placeholder="Enter report title"
          />

          <div className={styles.togglesBlock}>
            <p className={styles.groupLabel}>Output options</p>
            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={options.includeCustomerDetails}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    includeCustomerDetails: e.target.checked,
                    includedSections: e.target.checked
                      ? Array.from(
                          new Set([
                            ...prev.includedSections,
                            "customer_details",
                          ])
                        )
                      : prev.includedSections.filter(
                          (s) => s !== "customer_details"
                        ),
                  }))
                }
              />
              <span>Include customer-level session details</span>
            </label>

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={options.includeMlMetrics}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    includeMlMetrics: e.target.checked,
                    includedSections: e.target.checked
                      ? Array.from(
                          new Set([
                            ...prev.includedSections,
                            "ml_evaluation",
                          ])
                        )
                      : prev.includedSections.filter(
                          (s) => s !== "ml_evaluation"
                        ),
                  }))
                }
              />
              <span>Include ML performance metrics</span>
            </label>

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={options.includeCharts}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    includeCharts: e.target.checked,
                  }))
                }
              />
              <span>Include visual charts in preview &amp; PDF</span>
            </label>

            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={options.includeRecoveryRecommendations}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    includeRecoveryRecommendations: e.target.checked,
                    includedSections: e.target.checked
                      ? Array.from(
                          new Set([
                            ...prev.includedSections,
                            "recovery_strategy",
                          ])
                        )
                      : prev.includedSections.filter(
                          (s) => s !== "recovery_strategy"
                        ),
                  }))
                }
              />
              <span>Include recovery recommendations</span>
            </label>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <p className={styles.groupLabel}>Included report sections</p>
          <div className={styles.sectionGrid}>
            {SECTION_IDS.map((id) => {
              const checked = options.includedSections.includes(id);
              return (
                <label key={id} className={styles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSection(id)}
                  />
                  <span>{REPORT_SECTION_DEFINITIONS[id].title}</span>
                </label>
              );
            })}
          </div>

          <p className={`${styles.groupLabel} ${styles.filterHeading}`}>
            Risk classification filter (customer table &amp; CSV)
          </p>
          <div className={styles.filterPills}>
            {ALL_RISK_FILTERS.map((level) => {
              const active = options.riskFilters.includes(level);
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => toggleRiskFilter(level)}
                  className={`${styles.filterPill} ${
                    active ? styles.filterPillActive : ""
                  }`}
                  aria-pressed={active}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
