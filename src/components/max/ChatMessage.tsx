"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Copy, Database, RotateCcw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  APPROVED_APP_ROUTES,
  maxChartSpecSchema,
  type ChatMessageItem,
  type MaxChartSpec,
} from "@/types/chat";
import styles from "./ChatMessage.module.css";

interface ChatMessageProps {
  message: ChatMessageItem;
  isLastAssistant: boolean;
  isStreaming: boolean;
  onRegenerate: () => void;
}

const APPROVED_HREFS = new Set<string>(
  APPROVED_APP_ROUTES.map((r) => r.href)
);

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(\/[a-zA-Z0-9\-_/]*\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={keyIdx++}>{token.slice(2, -2)}</strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code key={keyIdx++} className={styles.inlineCode}>
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && APPROVED_HREFS.has(linkMatch[2])) {
        tokens.push(
          <Link
            key={keyIdx++}
            href={linkMatch[2]}
            className={styles.routeLink}
          >
            {linkMatch[1]}
          </Link>
        );
      } else {
        tokens.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function ChartSpecBlock({ spec }: { spec: MaxChartSpec }) {
  return (
    <div className={styles.chartCard}>
      <p className={styles.chartTitle}>{spec.title}</p>
      {spec.subtitle && (
        <p className={styles.chartSubtitle}>{spec.subtitle}</p>
      )}
      <div className={styles.chartBox}>
        <ResponsiveContainer width="100%" height={220}>
          {spec.type === "line" ? (
            <LineChart data={spec.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
              />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              {spec.series.map((s, idx) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.name}
                  stroke={s.color ?? (idx === 0 ? "#2563eb" : "#64748b")}
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          ) : (
            <BarChart data={spec.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
              />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  fontSize: "12px",
                }}
              />
              <Legend />
              {spec.series.map((s, idx) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color ?? (idx === 0 ? "#2563eb" : "#64748b")}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function sanitizeVisibleProse(text: string): string {
  // Remove raw hexadecimal color codes (e.g. #dc2626, #2563EB) from conversational text
  return text
    .replace(/\s*\(#?[0-9a-fA-F]{6}\)/g, "")
    .replace(/(?<![\w/])#[0-9a-fA-F]{6}\b/g, "")
    .replace(/(?<![\w/])#[0-9a-fA-F]{3}\b/g, "")
    .replace(/\s{2,}/g, " ");
}

function renderMarkdownBlocks(content: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  const renderTextSection = (rawSection: string) => {
    const textSection = sanitizeVisibleProse(rawSection);
    const lines = textSection.split("\n");
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Headings
      const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        if (level === 1) {
          blocks.push(
            <h3 key={blockKey++} className={styles.mdH1}>
              {renderInlineMarkdown(text)}
            </h3>
          );
        } else if (level === 2) {
          blocks.push(
            <h4 key={blockKey++} className={styles.mdH2}>
              {renderInlineMarkdown(text)}
            </h4>
          );
        } else {
          blocks.push(
            <h5 key={blockKey++} className={styles.mdH3}>
              {renderInlineMarkdown(text)}
            </h5>
          );
        }
        i += 1;
        continue;
      }

      // Markdown table
      if (
        trimmed.startsWith("|") &&
        i + 1 < lines.length &&
        /^\s*\|?[\s:|-]+\|/.test(lines[i + 1])
      ) {
        const parseRow = (rowLine: string) =>
          rowLine
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());

        const headers = parseRow(trimmed);
        i += 2; // skip header & separator
        const bodyRows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith("|")) {
          bodyRows.push(parseRow(lines[i]));
          i += 1;
        }

        blocks.push(
          <div key={blockKey++} className={styles.tableScroll}>
            <table className={styles.mdTable}>
              <thead>
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx}>{renderInlineMarkdown(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {headers.map((_, cIdx) => (
                      <td key={cIdx}>
                        {renderInlineMarkdown(row[cIdx] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
          i += 1;
        }
        blocks.push(
          <ul key={blockKey++} className={styles.mdList}>
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
          i += 1;
        }
        blocks.push(
          <ol key={blockKey++} className={styles.mdOrderedList}>
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph
      const paraLines: string[] = [trimmed];
      i += 1;
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^(#{1,3}\s+|[-*]\s+|\d+\.\s+|\|)/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i += 1;
      }

      blocks.push(
        <p key={blockKey++} className={styles.mdParagraph}>
          {renderInlineMarkdown(paraLines.join(" "))}
        </p>
      );
    }
  };

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      renderTextSection(content.slice(lastIdx, match.index));
    }

    const lang = match[1].trim().toLowerCase();
    const codeBody = match[2].trim();

    if (lang === "chart-spec") {
      try {
        const parsedJson = JSON.parse(codeBody);
        const validated = maxChartSpecSchema.safeParse(parsedJson);
        if (validated.success) {
          blocks.push(
            <ChartSpecBlock key={blockKey++} spec={validated.data} />
          );
        } else {
          blocks.push(
            <p key={blockKey++} className={styles.mdParagraph}>
              Chart omitted: invalid chart specification.
            </p>
          );
        }
      } catch {
        // Hide incomplete or malformed chart-spec JSON from visible conversational prose
      }
    } else if (
      lang === "json" &&
      (codeBody.includes('"chart-spec"') || codeBody.includes('"series"'))
    ) {
      // Suppress internal JSON chart payloads from visible chat prose
    } else {
      blocks.push(
        <pre key={blockKey++} className={styles.codeBlock}>
          <code>{codeBody}</code>
        </pre>
      );
    }

    lastIdx = fenceRegex.lastIndex;
  }

  if (lastIdx < content.length) {
    renderTextSection(content.slice(lastIdx));
  }

  return blocks;
}

export default function ChatMessage({
  message,
  isLastAssistant,
  isStreaming,
  onRegenerate,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  const isUser = message.role === "user";

  return (
    <div
      className={`${styles.row} ${isUser ? styles.userRow : styles.assistantRow}`}
    >
      <div
        className={`${styles.avatar} ${
          isUser ? styles.userAvatar : styles.assistantAvatar
        }`}
        aria-hidden="true"
      >
        {isUser ? "U" : "M"}
      </div>

      <div
        className={`${styles.bubble} ${
          isUser ? styles.userBubble : styles.assistantBubble
        } ${message.isError ? styles.errorBubble : ""}`}
      >
        <div className={styles.metaRow}>
          <span className={styles.senderName}>
            {isUser ? "You" : "Max"}
          </span>
          {!isUser && message.toolTraces && message.toolTraces.length > 0 && (
            <div className={styles.traces}>
              {message.toolTraces.map((trace, idx) => (
                <span key={idx} className={styles.traceBadge} title={trace.summary}>
                  <Database size={11} />
                  <span>{trace.name}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={styles.body}>
          {message.content ? (
            renderMarkdownBlocks(message.content)
          ) : message.isStreaming ? (
            <p className={styles.thinking}>Thinking...</p>
          ) : null}
        </div>

        {!isUser && !message.isStreaming && message.content && (
          <div className={styles.actionsRow}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => void handleCopy()}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            {isLastAssistant && !isStreaming && (
              <button
                type="button"
                className={styles.actionBtn}
                onClick={onRegenerate}
              >
                <RotateCcw size={12} />
                <span>{message.isError ? "Retry" : "Regenerate"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
