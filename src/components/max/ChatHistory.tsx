"use client";

import { useState } from "react";
import { Check, MessageSquare, Pencil, Plus, Trash2, X } from "lucide-react";
import type { ChatConversation } from "@/types/chat";
import styles from "./ChatHistory.module.css";

interface ChatHistoryProps {
  conversations: ChatConversation[];
  activeId: string | null;
  isLoading: boolean;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
}

export default function ChatHistory({
  conversations,
  activeId,
  isLoading,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
  onClearAll,
}: ChatHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  function startRename(conv: ChatConversation) {
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  }

  async function commitRename(id: string) {
    if (draftTitle.trim()) {
      await onRename(id, draftTitle);
    }
    setEditingId(null);
  }

  return (
    <div className={styles.container} aria-label="Max conversation history">
      <div className={styles.topActions}>
        <button
          type="button"
          className="btn-primary"
          onClick={onNewChat}
        >
          <Plus size={14} />
          <span>New conversation</span>
        </button>

        {conversations.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void onClearAll()}
          >
            <Trash2 size={13} />
            <span>Clear history</span>
          </button>
        )}
      </div>

      <p className={styles.listLabel}>
        Local conversation history ({conversations.length})
      </p>

      <div className={styles.list}>
        {isLoading ? (
          <p className={styles.emptyText}>Loading conversation history...</p>
        ) : conversations.length === 0 ? (
          <p className={styles.emptyText}>
            No saved conversations yet. Start a conversation to ask Max about
            your customer journeys or ML model.
          </p>
        ) : (
          conversations.map((conv) => {
            const active = conv.id === activeId;
            const isEditing = editingId === conv.id;

            return (
              <div
                key={conv.id}
                className={`${styles.item} ${active ? styles.itemActive : ""}`}
              >
                {isEditing ? (
                  <div className={styles.editRow}>
                    <input
                      type="text"
                      className={styles.editInput}
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          void commitRename(conv.id);
                        } else if (e.key === "Escape") {
                          setEditingId(null);
                        }
                      }}
                      aria-label="Conversation title"
                      autoFocus
                    />
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => void commitRename(conv.id)}
                      aria-label="Save conversation title"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className={styles.selectBtn}
                      onClick={() => onSelect(conv.id)}
                    >
                      <MessageSquare size={13} className={styles.itemIcon} />
                      <span className={styles.itemText}>
                        <span className={styles.itemTitle}>{conv.title}</span>
                        <span className={styles.itemMeta}>
                          {conv.datasetName ?? "General"} ·{" "}
                          {conv.messages.length} msgs
                        </span>
                      </span>
                    </button>

                    <div className={styles.itemActions}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => startRename(conv)}
                        aria-label={`Rename ${conv.title}`}
                        title="Rename"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => void onDelete(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
