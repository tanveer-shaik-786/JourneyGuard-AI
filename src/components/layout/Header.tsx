"use client";

import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, RefreshCw } from "lucide-react";
import type { Theme } from "@/types/analysis";
import { useDataset } from "@/hooks/useDataset";
import { useAnalysis } from "@/hooks/useAnalysis";
import { formatNumber } from "@/lib/utils";
import styles from "./Header.module.css";

interface HeaderProps {
  theme: Theme;
  onThemeChange: () => void;
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  "/": "Overview Dashboard",
  "/upload": "Upload & Analyze",
  "/journeys": "Customer Journeys",
  "/friction": "Friction Analytics",
  "/insights": "AI Insights",
  "/recovery": "Recovery Center",
  "/model": "ML Model Performance",
  "/history": "Analysis History",
  "/reports": "Reports",
};

export default function Header({
  theme,
  onThemeChange,
  onOpenMobileMenu,
}: HeaderProps) {
  const pathname = usePathname();
  const { records, metadata } = useDataset();
  const { health, refreshHealth } = useAnalysis();

  const pageTitle = ROUTE_TITLES[pathname] ?? "Workspace";

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.left}>
          <button
            type="button"
            className={styles.menuButton}
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={16} />
          </button>

          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <span className={styles.breadcrumbRoot}>
              JourneyGuard AI
            </span>
            <span className={styles.breadcrumbSep}>&gt;</span>
            <span className={styles.breadcrumbPage}>{pageTitle}</span>
          </nav>
        </div>

        <div className={styles.right}>
          <div className={styles.datasetPill}>
            <span>
              {records.length > 0
                ? `${metadata?.fileName ?? "Dataset"} (${formatNumber(records.length)})`
                : "No active dataset"}
            </span>
          </div>

          <div
            className={`${styles.statusBadge} ${
              health?.geminiVerified
                ? styles.statusOnline
                : styles.statusOffline
            }`}
            title={
              health?.message ??
              "Checking server and Gemini generation status..."
            }
          >
            <span className={styles.dot} />
            <span>
              {health?.geminiVerified
                ? "Gemini Verified"
                : health?.apiKeyConfigured
                  ? "Gemini Unavailable"
                  : "API Key Missing"}
            </span>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => void refreshHealth()}
            title="Refresh API status"
          >
            <RefreshCw size={13} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={onThemeChange}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? (
              <Sun size={14} />
            ) : (
              <Moon size={14} />
            )}
            <span className="hidden sm:inline">
              {theme === "dark" ? "Light" : "Dark"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
