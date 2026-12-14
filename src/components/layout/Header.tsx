"use client";

import { Moon, Sun, Download } from "lucide-react";
import type { Theme, NavigationTab } from "@/types/analysis";
import { formatNumber } from "@/lib/utils";

interface HeaderProps {
  theme: Theme;
  activeTab: NavigationTab;
  pageTitle: string;
  datasetCount: number;
  datasetName?: string;
  canExport: boolean;
  onThemeChange: () => void;
  onExportReport: () => void;
}

export default function Header({
  theme,
  activeTab,
  pageTitle,
  datasetCount,
  datasetName,
  canExport,
  onThemeChange,
  onExportReport,
}: HeaderProps) {
  return (
    <header className="border-divider border-b bg-[var(--surface)] px-4 py-3 sm:px-7">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-muted text-xs">
            Workspace / {activeTab}
          </p>
          <h1 className="mt-0.5 text-base font-semibold tracking-tight">
            {pageTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="surface-subtle hidden items-center gap-2 px-3 py-1.5 text-xs sm:inline-flex">
            <span
              className={`h-2 w-2 rounded-full ${
                datasetCount > 0 ? "bg-emerald-600" : "bg-slate-400"
              }`}
            />
            <span className="text-muted">
              {datasetCount > 0
                ? `${formatNumber(datasetCount)} records${datasetName ? ` · ${datasetName}` : ""}`
                : "No dataset loaded"}
            </span>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={onThemeChange}
            aria-label="Toggle color theme"
            title={
              theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
          >
            {theme === "dark" ? (
              <Sun size={15} />
            ) : (
              <Moon size={15} />
            )}
            <span className="hidden sm:inline">
              {theme === "dark" ? "Light" : "Dark"}
            </span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={onExportReport}
            disabled={!canExport}
          >
            <Download size={15} />
            <span>Export report</span>
          </button>
        </div>
      </div>
    </header>
  );
}
