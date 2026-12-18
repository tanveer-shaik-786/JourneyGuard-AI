"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatReadableTimestamp } from "@/lib/report-utils";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { ReportData, ReportSectionId } from "@/types/report";
import styles from "./ReportPreview.module.css";

interface ReportPreviewProps {
  report: ReportData;
}

const ROWS_PER_PAGE = 25;

export default function ReportPreview({ report }: ReportPreviewProps) {
  const [customerPage, setCustomerPage] = useState(1);

  const isEnabled = (id: ReportSectionId) =>
    report.sections.some((s) => s.id === id && s.enabled);

  const totalCustomerPages = Math.max(
    1,
    Math.ceil(report.customerRiskRows.length / ROWS_PER_PAGE)
  );
  const safePage = Math.min(customerPage, totalCustomerPages);
  const pagedCustomers = report.customerRiskRows.slice(
    (safePage - 1) * ROWS_PER_PAGE,
    safePage * ROWS_PER_PAGE
  );

  return (
    <article
      className={styles.documentCanvas}
      aria-label="Report document preview"
    >
      {/* Document Cover / Header */}
      <header className={styles.docHeader}>
        <div className={styles.docBrandRow}>
          <span className={styles.docBrand}>
            JOURNEYGUARD AI · CUSTOMER INTELLIGENCE
          </span>
          <span className={styles.docId}>
            Report ID: {report.metadata.reportId}
          </span>
        </div>
        <h2 className={styles.docTitle}>{report.metadata.title}</h2>
        <div className={styles.docMetaGrid}>
          <div>
            <span className={styles.metaLabel}>Dataset</span>
            <span className={styles.metaValue}>
              {report.metadata.datasetName} ({report.metadata.datasetSource})
            </span>
          </div>
          <div>
            <span className={styles.metaLabel}>Analysis Timestamp</span>
            <span className={styles.metaValue}>
              {formatReadableTimestamp(report.metadata.analysisTimestamp)}
            </span>
          </div>
          <div>
            <span className={styles.metaLabel}>ML Model Version</span>
            <span className={styles.metaValue}>
              {report.metadata.mlModelVersion}
            </span>
          </div>
          <div>
            <span className={styles.metaLabel}>Generated On</span>
            <span className={styles.metaValue}>
              {formatReadableTimestamp(report.metadata.generatedAt)}
            </span>
          </div>
        </div>
      </header>

      {/* Executive Summary */}
      {isEnabled("executive_summary") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>Executive Summary</h3>
          <div className={styles.kpiStrip}>
            <div className={styles.kpiCell}>
              <span className={styles.kpiLabel}>Total Sessions</span>
              <strong className={styles.kpiValue}>
                {formatNumber(report.kpis.totalSessions)}
              </strong>
            </div>
            <div className={styles.kpiCell}>
              <span className={styles.kpiLabel}>Unique Customers</span>
              <strong className={styles.kpiValue}>
                {formatNumber(report.kpis.uniqueCustomers)}
              </strong>
            </div>
            <div className={styles.kpiCell}>
              <span className={styles.kpiLabel}>Avg Risk Score</span>
              <strong className={styles.kpiValue}>
                {report.kpis.averageRiskScore}/100
              </strong>
            </div>
            <div className={styles.kpiCell}>
              <span className={styles.kpiLabel}>High &amp; Critical</span>
              <strong className={styles.kpiValue}>
                {formatNumber(report.kpis.highAndCriticalSessions)}
              </strong>
            </div>
          </div>

          <p className={styles.bodyText}>
            {report.executiveSummary.aiSummary}
          </p>

          {report.executiveSummary.recommendations.length > 0 && (
            <div className={styles.subBlock}>
              <h4 className={styles.subHeading}>
                Business Recommendations
              </h4>
              <ul className={styles.bulletList}>
                {report.executiveSummary.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Financial Risk */}
      {isEnabled("financial_risk") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>
            Estimated Cart Value Exposure
          </h3>
          <table className={styles.docTable}>
            <thead>
              <tr>
                <th>Financial Metric</th>
                <th>Amount</th>
                <th>Coverage / Basis</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Total Cart Value</td>
                <td>
                  {formatCurrency(report.financialRisk.totalCartValue)}
                </td>
                <td>
                  {formatNumber(report.financialRisk.validCartValueCount)} of{" "}
                  {formatNumber(report.financialRisk.totalSessions)} sessions
                </td>
              </tr>
              <tr>
                <td>Average Cart Value</td>
                <td>
                  {formatCurrency(report.financialRisk.averageCartValue)}
                </td>
                <td>Mean across valid cart sessions</td>
              </tr>
              <tr>
                <td>High &amp; Critical Risk Cart Value</td>
                <td>
                  {formatCurrency(
                    report.financialRisk.highAndCriticalCartValue
                  )}
                </td>
                <td>
                  High:{" "}
                  {formatCurrency(report.financialRisk.highRiskCartValue)} |
                  Critical:{" "}
                  {formatCurrency(report.financialRisk.criticalRiskCartValue)}
                </td>
              </tr>
              <tr>
                <td>Probability-Weighted Exposure</td>
                <td>
                  <strong>
                    {formatCurrency(
                      report.financialRisk.probabilityWeightedExposure
                    )}
                  </strong>
                </td>
                <td>
                  {report.financialRisk.exposureShareOfTotalPct}% of total (
                  {report.financialRisk.predictionCoveragePct}% ML coverage)
                </td>
              </tr>
              <tr>
                <td>Recovery Candidates Cart Value</td>
                <td>
                  {formatCurrency(
                    report.financialRisk.recoveryCandidatesCartValue
                  )}
                </td>
                <td>Associated with eligible recovery candidates</td>
              </tr>
            </tbody>
          </table>
          <p className={styles.caption}>
            {report.financialRisk.disclaimer}
          </p>
        </section>
      )}

      {/* Risk Distribution */}
      {isEnabled("risk_analysis") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>
            Risk Distribution &amp; Segmentation
          </h3>

          {report.options.includeCharts &&
            report.riskDistribution.length > 0 && (
              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={report.riskDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#475569", fontSize: 12 }}
                    />
                    <YAxis tick={{ fill: "#475569", fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Sessions" radius={[4, 4, 0, 0]}>
                      {report.riskDistribution.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

          {report.riskSegmentation.length > 0 && (
            <table className={styles.docTable}>
              <thead>
                <tr>
                  <th>Classification</th>
                  <th>Sessions</th>
                  <th>Share (%)</th>
                  <th>Associated Cart Value</th>
                </tr>
              </thead>
              <tbody>
                {report.riskSegmentation.map((seg) => (
                  <tr key={seg.classification}>
                    <td>{seg.classification}</td>
                    <td>{formatNumber(seg.sessions)}</td>
                    <td>{seg.percentage.toFixed(1)}%</td>
                    <td>{formatCurrency(seg.associatedCartValue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* Friction Analysis */}
      {isEnabled("friction_analysis") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>Friction Analysis</h3>
          <p className={styles.caption}>
            {report.frictionAnalysis.overlapNotice}
          </p>

          {report.options.includeCharts &&
            report.frictionAnalysis.items.length > 0 && (
              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={report.frictionAnalysis.items.slice(0, 7)}
                    layout="vertical"
                    margin={{ left: 30, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      tick={{ fill: "#475569", fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={150}
                      tick={{ fill: "#334155", fontSize: 11 }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="affectedSessions"
                      name="Affected Sessions"
                      fill="#2563eb"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

          <table className={styles.docTable}>
            <thead>
              <tr>
                <th>Friction Category</th>
                <th>Sessions</th>
                <th>Share</th>
                <th>Severity (C/H/M/L)</th>
                <th>Cart Value</th>
                <th>Likely Root Cause &amp; Improvement</th>
              </tr>
            </thead>
            <tbody>
              {report.frictionAnalysis.items.map((item) => (
                <tr key={item.category}>
                  <td>{item.label}</td>
                  <td>{formatNumber(item.affectedSessions)}</td>
                  <td>{item.percentageOfSessions.toFixed(1)}%</td>
                  <td>
                    {item.severityDistribution.Critical}/
                    {item.severityDistribution.High}/
                    {item.severityDistribution.Medium}/
                    {item.severityDistribution.Low}
                  </td>
                  <td>{formatCurrency(item.associatedCartValue)}</td>
                  <td>
                    <div>{item.likelyRootCause}</div>
                    <div className={styles.mutedInline}>
                      Improvement: {item.suggestedImprovement}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Customer Risk Table */}
      {isEnabled("customer_details") && (
        <section className={styles.docSection}>
          <div className={styles.tableHeaderRow}>
            <h3 className={styles.sectionHeading}>
              Customer Session Risk Assessment (
              {formatNumber(report.customerRiskRows.length)} of{" "}
              {formatNumber(report.totalCustomersBeforeFilter)} sessions)
            </h3>
            {totalCustomerPages > 1 && (
              <div className={`${styles.pager} no-print`}>
                <button
                  type="button"
                  className={styles.pagerBtn}
                  disabled={safePage <= 1}
                  onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </button>
                <span className={styles.pagerInfo}>
                  Page {safePage} / {totalCustomerPages}
                </span>
                <button
                  type="button"
                  className={styles.pagerBtn}
                  disabled={safePage >= totalCustomerPages}
                  onClick={() =>
                    setCustomerPage((p) =>
                      Math.min(totalCustomerPages, p + 1)
                    )
                  }
                >
                  Next
                </button>
              </div>
            )}
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.docTable}>
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Customer</th>
                  <th>ML Prob</th>
                  <th>Score</th>
                  <th>Risk</th>
                  <th>Cart Value</th>
                  <th>Friction</th>
                  <th>Recovery Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {pagedCustomers.map((row) => (
                  <tr key={row.sessionId}>
                    <td>{row.sessionId}</td>
                    <td>{row.customerId}</td>
                    <td>
                      {row.mlProbability !== null
                        ? `${(row.mlProbability * 100).toFixed(1)}%`
                        : "N/A"}
                    </td>
                    <td>{row.riskScore}</td>
                    <td>{row.riskClassification}</td>
                    <td>
                      {row.cartValue !== null
                        ? formatCurrency(row.cartValue)
                        : "N/A"}
                    </td>
                    <td>{row.frictionPoints.join(", ")}</td>
                    <td>{row.recoveryRecommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Recovery Strategy */}
      {isEnabled("recovery_strategy") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>
            Recovery Strategy &amp; Candidates (
            {formatNumber(report.recoveryStrategy.candidates.length)})
          </h3>
          <p className={styles.caption}>
            {report.recoveryStrategy.workflowNotice}
          </p>

          <div className={styles.tableScroll}>
            <table className={styles.docTable}>
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Risk</th>
                  <th>Priority</th>
                  <th>Cart Value</th>
                  <th>Recommended Action</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.recoveryStrategy.candidates
                  .slice(0, 50)
                  .map((c) => (
                    <tr key={c.sessionId}>
                      <td>{c.sessionId}</td>
                      <td>
                        {c.riskScore} ({c.riskClassification})
                      </td>
                      <td>{c.recoveryPriority}</td>
                      <td>
                        {c.cartValue !== null
                          ? formatCurrency(c.cartValue)
                          : "N/A"}
                      </td>
                      <td>{c.recommendedAction}</td>
                      <td>{c.actionStatus}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {report.recoveryStrategy.candidates.length > 50 && (
            <p className={styles.caption}>
              Showing top 50 recovery candidates in preview. Export CSV or
              JSON for all{" "}
              {formatNumber(report.recoveryStrategy.candidates.length)}{" "}
              candidates.
            </p>
          )}
        </section>
      )}

      {/* ML Evaluation */}
      {isEnabled("ml_evaluation") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>ML Model Evaluation</h3>
          {report.mlEvaluation.available &&
          report.mlEvaluation.evaluation ? (
            <>
              <p className={styles.caption}>
                {report.mlEvaluation.evaluation.syntheticNotice}
              </p>

              <div className={styles.kpiStrip}>
                <div className={styles.kpiCell}>
                  <span className={styles.kpiLabel}>Accuracy</span>
                  <strong className={styles.kpiValue}>
                    {(
                      report.mlEvaluation.evaluation.metrics.accuracy * 100
                    ).toFixed(2)}
                    %
                  </strong>
                </div>
                <div className={styles.kpiCell}>
                  <span className={styles.kpiLabel}>Precision</span>
                  <strong className={styles.kpiValue}>
                    {(
                      report.mlEvaluation.evaluation.metrics.precision * 100
                    ).toFixed(2)}
                    %
                  </strong>
                </div>
                <div className={styles.kpiCell}>
                  <span className={styles.kpiLabel}>Recall</span>
                  <strong className={styles.kpiValue}>
                    {(
                      report.mlEvaluation.evaluation.metrics.recall * 100
                    ).toFixed(2)}
                    %
                  </strong>
                </div>
                <div className={styles.kpiCell}>
                  <span className={styles.kpiLabel}>ROC-AUC</span>
                  <strong className={styles.kpiValue}>
                    {report.mlEvaluation.evaluation.metrics.rocAuc.toFixed(4)}
                  </strong>
                </div>
              </div>

              {report.options.includeCharts &&
                report.mlEvaluation.evaluation.rocCurve.length > 0 && (
                  <div className={styles.chartBox}>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart
                        data={report.mlEvaluation.evaluation.rocCurve}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#e2e8f0"
                        />
                        <XAxis
                          dataKey="x"
                          type="number"
                          domain={[0, 1]}
                          tick={{ fill: "#475569", fontSize: 11 }}
                        />
                        <YAxis
                          dataKey="y"
                          type="number"
                          domain={[0, 1]}
                          tick={{ fill: "#475569", fontSize: 11 }}
                        />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="y"
                          name="TPR (ROC)"
                          stroke="#2563eb"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

              <table className={styles.docTable}>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Importance</th>
                    <th>Share (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.mlEvaluation.featureImportance.map((f) => (
                    <tr key={f.feature}>
                      <td>{f.feature}</td>
                      <td>{f.importance.toFixed(4)}</td>
                      <td>{f.percentage.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className={styles.bodyText}>
              {report.mlEvaluation.error ??
                "Model evaluation metrics are currently unavailable."}
            </p>
          )}
        </section>
      )}

      {/* Methodology & Limitations */}
      {isEnabled("methodology_limitations") && (
        <section className={styles.docSection}>
          <h3 className={styles.sectionHeading}>
            Methodology &amp; Key Limitations
          </h3>
          <ul className={styles.bulletList}>
            {report.limitations.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
