import type { ReportType } from "@/types/report";

const FILE_SLUG_MAP: Record<ReportType, string> = {
  executive_summary: "Executive_Report",
  customer_risk: "Customer_Risk_Report",
  friction_analysis: "Friction_Analysis_Report",
  recovery_strategy: "Recovery_Strategy_Report",
  ml_evaluation: "ML_Evaluation_Report",
  complete_intelligence: "Complete_Intelligence_Report",
};

/**
 * Formats an ISO timestamp into YYYY-MM-DD in local time.
 */
export function formatReportDateSlug(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO date string into a readable timestamp.
 */
export function formatReadableTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/**
 * Generates standardized filenames like JourneyGuard_Executive_Report_2026-12-18.pdf
 */
export function buildReportFilename(
  reportType: ReportType,
  extension: "pdf" | "csv" | "json",
  suffix?: string,
  date: Date = new Date()
): string {
  const slug = FILE_SLUG_MAP[reportType] ?? "Report";
  const dateSlug = formatReportDateSlug(date);
  const extra = suffix ? `_${suffix}` : "";
  return `JourneyGuard_${slug}${extra}_${dateSlug}.${extension}`;
}

/**
 * Formats currency using ASCII "INR " prefix for jsPDF standard fonts
 * which do not include the Unicode Rupee glyph (₹).
 */
export function formatPdfCurrency(
  value: number | null | undefined
): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "N/A";
  }
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return `INR ${formatted}`;
}

/**
 * Normalizes text for standard PDF fonts by replacing unsupported Unicode
 * punctuation/symbols with clean ASCII equivalents.
 */
export function sanitizePdfText(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/•/g, "-")
    .replace(/…/g, "...")
    .replace(/×/g, "x")
    .replace(/−/g, "-")
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .trim();
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toFixed(decimals)}%`;
}
