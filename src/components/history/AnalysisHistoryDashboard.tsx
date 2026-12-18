"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, FolderOpen } from "lucide-react";
import { useAnalysis } from "@/hooks/useAnalysis";
import {
  clearAnalysisHistory,
  deleteAnalysisSnapshot,
  listAnalysisHistory,
  type AnalysisHistoryEntry,
} from "@/services/history.service";
import { formatNumber } from "@/lib/utils";
import styles from "./AnalysisHistoryDashboard.module.css";

export default function AnalysisHistoryDashboard() {
  const router = useRouter();
  const { activeHistoryId, loadHistoryEntry } = useAnalysis();
  const [entries, setEntries] = useState<AnalysisHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    listAnalysisHistory()
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load local analysis history."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    await deleteAnalysisSnapshot(id);
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleClearAll() {
    await clearAnalysisHistory();
    setEntries([]);
  }

  function handleReopen(entry: AnalysisHistoryEntry) {
    loadHistoryEntry(entry);
    router.push("/");
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>Analysis History</h2>
          <p className={styles.subtitle}>
            Reopen or manage previously completed hybrid ML and Gemini
            analysis snapshots.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary"
          disabled={!entries.length}
          onClick={() => void handleClearAll()}
        >
          <Trash2 size={14} /> Clear all history
        </button>
      </div>

      <p className={styles.notice}>
        Analysis history is stored locally in this browser via
        IndexedDB and is not synchronized across devices. Active CSV
        datasets remain separate from historical snapshots.
      </p>

      <section className={styles.card}>
        {loading ? (
          <div className={styles.empty}>
            Loading saved analysis history...
          </div>
        ) : error ? (
          <div className={styles.empty}>{error}</div>
        ) : entries.length === 0 ? (
          <div className={styles.empty}>
            No saved analysis runs found yet. Run an analysis from
            Upload &amp; Analyze to persist a snapshot here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dataset</th>
                  <th>Timestamp</th>
                  <th>Model version</th>
                  <th>Sessions</th>
                  <th>Avg risk</th>
                  <th>AI status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="font-medium">
                        {entry.datasetName}
                      </span>
                      {entry.id === activeHistoryId && (
                        <span className="surface-subtle text-muted ml-2 px-1.5 py-0.5 text-[10px]">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="text-muted text-xs">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="text-muted font-mono text-xs">
                      {entry.mlModelVersion}
                    </td>
                    <td className="tabular-nums">
                      {formatNumber(entry.sessionCount)}
                    </td>
                    <td className="tabular-nums font-medium">
                      {entry.averageRisk}/100
                    </td>
                    <td>
                      <span
                        className={
                          entry.geminiStatus === "completed"
                            ? styles.badgeOk
                            : styles.badgeWarn
                        }
                      >
                        {entry.geminiStatus === "completed"
                          ? "ML + Gemini"
                          : entry.geminiStatus === "partial"
                            ? "Partial AI"
                            : "ML Only"}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actionsCell}>
                        <button
                          type="button"
                          className="btn-secondary px-2.5 py-1 text-xs"
                          onClick={() => handleReopen(entry)}
                        >
                          <FolderOpen size={13} /> Reopen
                        </button>
                        <button
                          type="button"
                          className="btn-secondary px-2 py-1 text-xs"
                          aria-label={`Delete ${entry.datasetName}`}
                          onClick={() => void handleDelete(entry.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
