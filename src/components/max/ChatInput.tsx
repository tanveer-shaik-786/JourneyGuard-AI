"use client";

import { useState, type KeyboardEvent } from "react";
import { Send, Square } from "lucide-react";
import type { MaxMode } from "@/types/chat";
import styles from "./ChatInput.module.css";

interface ChatInputProps {
  mode: MaxMode;
  isStreaming: boolean;
  compact?: boolean;
  onModeChange: (mode: MaxMode) => void;
  onSend: (content: string) => void;
  onStop: () => void;
}

const MAX_LENGTH = 4000;

export default function ChatInput({
  mode,
  isStreaming,
  compact = false,
  onModeChange,
  onSend,
  onStop,
}: ChatInputProps) {
  const [value, setValue] = useState("");

  function submit() {
    const trimmed = value.trim();
    if (!trimmed || isStreaming) return;
    setValue("");
    onSend(trimmed);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className={`${styles.composerWrap} ${compact ? styles.compact : ""}`}>
      <div className={styles.composerBox}>
        <textarea
          className={styles.textarea}
          rows={compact ? 2 : 3}
          maxLength={MAX_LENGTH}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            mode === "intelligence"
              ? "Ask Max about your analysis, customers, friction, recovery, or ML metrics..."
              : "Ask Max anything about customer journey analytics or ML..."
          }
          aria-label="Message Max"
        />

        <div className={styles.toolbar}>
          <div className={styles.leftControls}>
            <select
              aria-label="Max assistant mode"
              className={styles.modeSelect}
              value={mode}
              onChange={(e) => onModeChange(e.target.value as MaxMode)}
              disabled={isStreaming}
            >
              <option value="intelligence">Journey Intelligence</option>
              <option value="general">General Assistant</option>
            </select>

            <span className={styles.charHint}>
              {value.length}/{MAX_LENGTH} · Gemini AI
            </span>
          </div>

          {isStreaming ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={onStop}
            >
              <Square size={13} />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              disabled={!value.trim()}
              onClick={submit}
            >
              <Send size={13} />
              <span>Send</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
