import type { jsPDF as JsPDFType } from "jspdf";
import {
  buildReportFilename,
  formatPdfCurrency,
  formatReadableTimestamp,
  sanitizePdfText,
} from "@/lib/report-utils";
import type { ReportData, ReportSectionId } from "@/types/report";

type AutoTableFn = (
  doc: JsPDFType,
  options: Record<string, unknown>
) => void;

const COLORS = {
  brandDark: [17, 24, 39] as [number, number, number],
  accent: [37, 99, 235] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  surfaceSubtle: [241, 245, 249] as [number, number, number],
  critical: [220, 38, 38] as [number, number, number],
  high: [234, 88, 12] as [number, number, number],
  medium: [217, 119, 6] as [number, number, number],
  low: [5, 150, 105] as [number, number, number],
};

function isSectionEnabled(
  report: ReportData,
  id: ReportSectionId
): boolean {
  return report.sections.some((s) => s.id === id && s.enabled);
}

function getDocCursorY(doc: JsPDFType, fallback = 30): number {
  const withTable = doc as JsPDFType & {
    lastAutoTable?: { finalY?: number };
  };
  return withTable.lastAutoTable?.finalY ?? fallback;
}

function ensureSpace(
  doc: JsPDFType,
  currentY: number,
  neededHeight: number
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 20) {
    doc.addPage("a4", "portrait");
    return 24;
  }
  return currentY;
}

function drawSectionHeading(
  doc: JsPDFType,
  title: string,
  y: number
): number {
  const nextY = ensureSpace(doc, y, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...COLORS.brandDark);
  doc.text(sanitizePdfText(title), 14, nextY);

  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.line(14, nextY + 2.5, pageWidth - 14, nextY + 2.5);
  return nextY + 8;
}

function drawWrappedParagraph(
  doc: JsPDFType,
  text: string,
  y: number,
  fontSize = 9.5
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - 28;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(fontSize);
  doc.setTextColor(31, 41, 55);

  const lines = doc.splitTextToSize(sanitizePdfText(text), maxWidth) as string[];
  let cursorY = y;
  const lineHeight = fontSize * 0.45 + 1.2;

  for (const line of lines) {
    cursorY = ensureSpace(doc, cursorY, lineHeight + 2);
    doc.text(line, 14, cursorY);
    cursorY += lineHeight;
  }
  return cursorY + 3;
}

function drawRiskBarChart(
  doc: JsPDFType,
  report: ReportData,
  startY: number
): number {
  const items = report.riskDistribution;
  if (!items.length) return startY;

  let y = ensureSpace(doc, startY, 54);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.brandDark);
  doc.text("Risk Distribution Chart (Session Counts)", 14, y);
  y += 6;

  const maxVal = Math.max(1, ...items.map((item) => item.value));
  const barMaxWidth = 105;

  for (const item of items) {
    y = ensureSpace(doc, y, 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    doc.text(sanitizePdfText(item.name), 14, y + 3.5);

    doc.setFillColor(...COLORS.surfaceSubtle);
    doc.rect(52, y, barMaxWidth, 4.5, "F");

    const barWidth = Math.max(1, (item.value / maxVal) * barMaxWidth);
    const barColor =
      item.name === "Critical"
        ? COLORS.critical
        : item.name === "High"
          ? COLORS.high
          : item.name === "Medium"
            ? COLORS.medium
            : item.name === "Low"
              ? COLORS.low
              : COLORS.muted;

    doc.setFillColor(...barColor);
    doc.rect(52, y, barWidth, 4.5, "F");

    doc.setTextColor(...COLORS.brandDark);
    doc.text(String(item.value), 52 + barMaxWidth + 4, y + 3.5);
    y += 7;
  }

  return y + 4;
}

function drawFrictionBarChart(
  doc: JsPDFType,
  report: ReportData,
  startY: number
): number {
  const items = report.frictionAnalysis.items.slice(0, 7);
  if (!items.length) return startY;

  let y = ensureSpace(doc, startY, items.length * 7 + 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.brandDark);
  doc.text("Friction Prevalence Chart (% of Sessions)", 14, y);
  y += 6;

  const maxPct = Math.max(
    1,
    ...items.map((item) => item.percentageOfSessions)
  );
  const barMaxWidth = 90;

  for (const item of items) {
    y = ensureSpace(doc, y, 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(55, 65, 81);
    const label = sanitizePdfText(item.label).slice(0, 28);
    doc.text(label, 14, y + 3.5);

    doc.setFillColor(...COLORS.surfaceSubtle);
    doc.rect(68, y, barMaxWidth, 4.5, "F");

    const barWidth = Math.max(
      1,
      (item.percentageOfSessions / maxPct) * barMaxWidth
    );
    doc.setFillColor(...COLORS.accent);
    doc.rect(68, y, barWidth, 4.5, "F");

    doc.setTextColor(...COLORS.brandDark);
    doc.text(
      `${item.affectedSessions} (${item.percentageOfSessions.toFixed(1)}%)`,
      68 + barMaxWidth + 4,
      y + 3.5
    );
    y += 7;
  }

  return y + 4;
}

function addHeadersAndFooters(doc: JsPDFType, report: ReportData): void {
  const totalPages = doc.getNumberOfPages();
  const generatedLabel = formatReadableTimestamp(report.metadata.generatedAt);

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    if (page > 1) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text(
        sanitizePdfText(
          `JourneyGuard AI | ${report.metadata.title}`
        ),
        14,
        11
      );
      doc.text(
        sanitizePdfText(`Dataset: ${report.metadata.datasetName}`),
        pageWidth - 14,
        11,
        { align: "right" }
      );
      doc.setDrawColor(...COLORS.border);
      doc.setLineWidth(0.2);
      doc.line(14, 13.5, pageWidth - 14, 13.5);
    }

    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.2);
    doc.line(14, pageHeight - 13, pageWidth - 14, pageHeight - 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      sanitizePdfText(
        `Generated ${generatedLabel} | Model ${report.metadata.mlModelVersion}`
      ),
      14,
      pageHeight - 8
    );
    doc.text(
      `Page ${page} of ${totalPages}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: "right" }
    );
  }
}

export async function generateReportPDF(
  report: ReportData
): Promise<{ blob: Blob; fileName: string }> {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const autoTable: AutoTableFn =
    (autoTableModule.default as unknown as AutoTableFn) ??
    (autoTableModule as unknown as AutoTableFn);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner (Cover / Page 1)
  doc.setFillColor(...COLORS.brandDark);
  doc.rect(0, 0, pageWidth, 38, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text("JOURNEYGUARD AI | CUSTOMER INTELLIGENCE REPORT", 14, 13);

  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(report.metadata.title),
    pageWidth - 28
  ) as string[];
  doc.text(titleLines[0] ?? "JourneyGuard AI Report", 14, 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText(
      `Dataset: ${report.metadata.datasetName} | Analysis: ${formatReadableTimestamp(
        report.metadata.analysisTimestamp
      )} | Model: ${report.metadata.mlModelVersion}`
    ),
    14,
    31
  );

  let y = 46;

  // KPI Summary Table
  autoTable(doc, {
    startY: y,
    head: [
      [
        "Analyzed Sessions",
        "Unique Customers",
        "Avg Risk Score",
        "High & Critical Risk",
        "Recovery Candidates",
      ],
    ],
    body: [
      [
        String(report.kpis.totalSessions),
        String(report.kpis.uniqueCustomers),
        `${report.kpis.averageRiskScore}/100`,
        `${report.kpis.highAndCriticalSessions} (${report.kpis.criticalRiskSessions} critical)`,
        String(report.kpis.recoveryCandidatesCount),
      ],
    ],
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
    margin: { left: 14, right: 14 },
  });
  y = getDocCursorY(doc, y) + 10;

  // 1. Executive Summary
  if (isSectionEnabled(report, "executive_summary")) {
    y = drawSectionHeading(doc, "1. Executive Summary", y);
    y = drawWrappedParagraph(doc, report.executiveSummary.aiSummary, y);

    if (report.executiveSummary.recommendations.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [["Priority Business Recommendations"]],
        body: report.executiveSummary.recommendations.map((rec) => [
          sanitizePdfText(rec),
        ]),
        styles: { fontSize: 8.5, cellPadding: 2.5, overflow: "linebreak" },
        headStyles: { fillColor: COLORS.accent, textColor: 255 },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 10;
    }
  }

  // 2. Financial Risk Exposure
  if (isSectionEnabled(report, "financial_risk")) {
    y = drawSectionHeading(
      doc,
      "2. Estimated Cart Value Exposure (Financial Risk)",
      y
    );
    autoTable(doc, {
      startY: y,
      head: [["Metric", "Value", "Notes"]],
      body: [
        [
          "Total Cart Value",
          formatPdfCurrency(report.financialRisk.totalCartValue),
          `${report.financialRisk.validCartValueCount} sessions with valid cart values`,
        ],
        [
          "Average Cart Value",
          formatPdfCurrency(report.financialRisk.averageCartValue),
          "Mean across valid cart sessions",
        ],
        [
          "High & Critical Risk Cart Value",
          formatPdfCurrency(report.financialRisk.highAndCriticalCartValue),
          `High: ${formatPdfCurrency(report.financialRisk.highRiskCartValue)} | Critical: ${formatPdfCurrency(report.financialRisk.criticalRiskCartValue)}`,
        ],
        [
          "Probability-Weighted Cart Exposure",
          formatPdfCurrency(
            report.financialRisk.probabilityWeightedExposure
          ),
          `${report.financialRisk.exposureShareOfTotalPct}% of total cart value (${report.financialRisk.predictionCoveragePct}% ML coverage)`,
        ],
        [
          "Recovery Candidates Cart Value",
          formatPdfCurrency(
            report.financialRisk.recoveryCandidatesCartValue
          ),
          "Model-estimated exposure; not realized recovery",
        ],
      ],
      styles: { fontSize: 8.5, cellPadding: 2.5, overflow: "linebreak" },
      headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
      margin: { left: 14, right: 14 },
    });
    y = getDocCursorY(doc, y) + 4;
    y = drawWrappedParagraph(doc, report.financialRisk.disclaimer, y, 8);
  }

  // 3. Risk Distribution & Chart
  if (isSectionEnabled(report, "risk_analysis")) {
    y = drawSectionHeading(doc, "3. Risk Distribution & Segmentation", y);
    if (report.options.includeCharts) {
      y = drawRiskBarChart(doc, report, y);
    }
    if (report.riskSegmentation.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [["Risk Band", "Sessions", "Share", "Associated Cart Value"]],
        body: report.riskSegmentation.map((seg) => [
          sanitizePdfText(seg.classification),
          String(seg.sessions),
          `${seg.percentage.toFixed(1)}%`,
          formatPdfCurrency(seg.associatedCartValue),
        ]),
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 10;
    }
  }

  // 4. Friction Analysis
  if (isSectionEnabled(report, "friction_analysis")) {
    y = drawSectionHeading(doc, "4. Friction Analysis", y);
    y = drawWrappedParagraph(
      doc,
      report.frictionAnalysis.overlapNotice,
      y,
      8.5
    );
    if (report.options.includeCharts) {
      y = drawFrictionBarChart(doc, report, y);
    }
    if (report.frictionAnalysis.items.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [
          [
            "Category",
            "Sessions",
            "Share",
            "Cart Value",
            "Avg Risk",
            "Recommended Improvement",
          ],
        ],
        body: report.frictionAnalysis.items.map((item) => [
          sanitizePdfText(item.label),
          String(item.affectedSessions),
          `${item.percentageOfSessions.toFixed(1)}%`,
          formatPdfCurrency(item.associatedCartValue),
          `${item.averageRiskScore}/100`,
          sanitizePdfText(item.suggestedImprovement),
        ]),
        styles: { fontSize: 8, cellPadding: 2.5, overflow: "linebreak" },
        headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
        columnStyles: {
          5: { cellWidth: 55 },
        },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 10;
    }
  }

  // 5. Recovery Strategy
  if (isSectionEnabled(report, "recovery_strategy")) {
    y = drawSectionHeading(doc, "5. Recovery Strategy & Candidates", y);
    y = drawWrappedParagraph(
      doc,
      report.recoveryStrategy.workflowNotice,
      y,
      8.5
    );
    const candidates = report.recoveryStrategy.candidates.slice(0, 200);
    if (candidates.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [
          [
            "Session",
            "Risk",
            "Priority",
            "Cart Value",
            "Primary Friction",
            "Recommended Action",
            "Status",
          ],
        ],
        body: candidates.map((c) => [
          sanitizePdfText(c.sessionId),
          `${c.riskScore} (${c.riskClassification})`,
          sanitizePdfText(c.recoveryPriority),
          formatPdfCurrency(c.cartValue),
          sanitizePdfText(c.primaryFriction),
          sanitizePdfText(c.recommendedAction),
          sanitizePdfText(c.actionStatus),
        ]),
        styles: { fontSize: 7.5, cellPadding: 2, overflow: "linebreak" },
        headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 10;
    }
  }

  // 6. ML Model Evaluation
  if (isSectionEnabled(report, "ml_evaluation")) {
    y = drawSectionHeading(doc, "6. ML Model Evaluation", y);
    if (report.mlEvaluation.available && report.mlEvaluation.evaluation) {
      const ev = report.mlEvaluation.evaluation;
      autoTable(doc, {
        startY: y,
        head: [
          [
            "Model Version",
            "Accuracy",
            "Baseline",
            "Precision",
            "Recall",
            "F1 Score",
            "ROC-AUC",
          ],
        ],
        body: [
          [
            sanitizePdfText(ev.modelVersion),
            `${(ev.metrics.accuracy * 100).toFixed(2)}%`,
            `${(ev.metrics.baselineAccuracy * 100).toFixed(2)}%`,
            `${(ev.metrics.precision * 100).toFixed(2)}%`,
            `${(ev.metrics.recall * 100).toFixed(2)}%`,
            `${(ev.metrics.f1Score * 100).toFixed(2)}%`,
            ev.metrics.rocAuc.toFixed(4),
          ],
        ],
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 6;

      autoTable(doc, {
        startY: y,
        head: [["Confusion Matrix", "Count", "Split Details", "Value"]],
        body: [
          [
            "True Negative (TN)",
            String(ev.confusionMatrix.trueNegative),
            "Train Sessions",
            String(ev.split.trainSessions),
          ],
          [
            "False Positive (FP)",
            String(ev.confusionMatrix.falsePositive),
            "Test Sessions",
            String(ev.split.testSessions),
          ],
          [
            "False Negative (FN)",
            String(ev.confusionMatrix.falseNegative),
            "Split Strategy",
            sanitizePdfText(ev.split.strategy),
          ],
          [
            "True Positive (TP)",
            String(ev.confusionMatrix.truePositive),
            "Algorithm",
            sanitizePdfText(ev.algorithm),
          ],
        ],
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
        margin: { left: 14, right: 14 },
      });
      y = getDocCursorY(doc, y) + 6;

      if (report.mlEvaluation.featureImportance.length > 0) {
        autoTable(doc, {
          startY: y,
          head: [["Feature", "Importance", "Share (%)"]],
          body: report.mlEvaluation.featureImportance.map((f) => [
            sanitizePdfText(f.feature),
            f.importance.toFixed(4),
            `${f.percentage.toFixed(2)}%`,
          ]),
          styles: { fontSize: 8, cellPadding: 2 },
          headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
          margin: { left: 14, right: 14 },
        });
        y = getDocCursorY(doc, y) + 8;
      }

      y = drawWrappedParagraph(doc, ev.syntheticNotice, y, 8.5);
    } else {
      y = drawWrappedParagraph(
        doc,
        report.mlEvaluation.error ??
          "ML model evaluation metrics are unavailable.",
        y
      );
    }
  }

  // 7. Customer Session Details (Landscape page for wide multi-column tables up to 1,250 sessions)
  if (
    isSectionEnabled(report, "customer_details") &&
    report.customerRiskRows.length > 0
  ) {
    doc.addPage("a4", "landscape");
    const landscapeY = drawSectionHeading(
      doc,
      `7. Customer Session Risk Details (${report.customerRiskRows.length} sessions)`,
      24
    );

    autoTable(doc, {
      startY: landscapeY,
      head: [
        [
          "Session ID",
          "Customer ID",
          "ML Prob",
          "Score",
          "Classification",
          "Cart Value",
          "Primary Friction",
          "Recovery Recommendation",
        ],
      ],
      body: report.customerRiskRows.map((row) => [
        sanitizePdfText(row.sessionId),
        sanitizePdfText(row.customerId),
        row.mlProbability !== null
          ? `${(row.mlProbability * 100).toFixed(1)}%`
          : "N/A",
        String(row.riskScore),
        sanitizePdfText(row.riskClassification),
        formatPdfCurrency(row.cartValue),
        sanitizePdfText(row.primaryFriction),
        sanitizePdfText(row.recoveryRecommendation),
      ]),
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        overflow: "linebreak",
      },
      headStyles: { fillColor: COLORS.brandDark, textColor: 255 },
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 24 },
        2: { cellWidth: 18 },
        3: { cellWidth: 14 },
        4: { cellWidth: 26 },
        5: { cellWidth: 24 },
        6: { cellWidth: 42 },
        7: { cellWidth: "auto" },
      },
      margin: { left: 14, right: 14, top: 20, bottom: 18 },
    });

    doc.addPage("a4", "portrait");
    y = 24;
  }

  // 8. Methodology & Limitations
  if (isSectionEnabled(report, "methodology_limitations")) {
    y = drawSectionHeading(doc, "Methodology & Limitations", y);
    for (const limitation of report.limitations) {
      y = drawWrappedParagraph(doc, `- ${limitation}`, y, 8.5);
    }
  }

  addHeadersAndFooters(doc, report);

  const fileName = buildReportFilename(
    report.metadata.reportType,
    "pdf",
    undefined,
    new Date(report.metadata.generatedAt)
  );
  const blob = doc.output("blob");

  return { blob, fileName };
}
