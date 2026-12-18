"use client";

import {
  History,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
} from "lucide-react";
import type { ContextHeader } from "@/types/chat";
import styles from "./ChatHeader.module.css";

interface ChatHeaderProps {
  contextHeader: ContextHeader;
  isExpanded: boolean;
  showHistory: boolean;
  onNewChat: () => void;
  onToggleHistory: () => void;
  onToggleExpanded: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export default function ChatHeader({
  contextHeader,
  isExpanded,
  showHistory,
  onNewChat,
  onToggleHistory,
  onToggleExpanded,
  onMinimize,
  onClose,
}: ChatHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.brandRow}>
        <div className={styles.avatar} aria-hidden="true">
          M
        </div>
        <div className={styles.brandText}>
          <div className={styles.titleLine}>
            <span className={styles.title}>Max</span>
            <span className={styles.pagePill} title={contextHeader.currentPageTitle}>
              {contextHeader.currentPageTitle}
            </span>
          </div>
          <p className={styles.subtitle}>
            AI Assistant ·{" "}
            {contextHeader.hasActiveAnalysis
              ? `${contextHeader.datasetName ?? "Dataset"} (${contextHeader.sessionCount})`
              : "No active analysis"}
          </p>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={onNewChat}
          title="New conversation"
          aria-label="New conversation"
        >
          <Plus size={14} />
        </button>

        <button
          type="button"
          className={`${styles.iconBtn} ${
            showHistory ? styles.iconBtnActive : ""
          }`}
          onClick={onToggleHistory}
          title="Conversation history"
          aria-label="Toggle conversation history"
          aria-pressed={showHistory}
        >
          <History size={14} />
        </button>

        <button
          type="button"
          className={`${styles.iconBtn} ${styles.desktopOnly}`}
          onClick={onToggleExpanded}
          title={isExpanded ? "Restore window size" : "Expand chat window"}
          aria-label={isExpanded ? "Restore window size" : "Expand chat window"}
          aria-pressed={isExpanded}
        >
          {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onMinimize}
          title="Minimize Max"
          aria-label="Minimize Max"
        >
          <Minus size={14} />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onClose}
          title="Close Max"
          aria-label="Close Max"
        >
          <X size={14} />
        </button>
      </div>
    </header>
  );
}
