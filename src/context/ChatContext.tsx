"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useDataset } from "@/hooks/useDataset";
import { useRecovery } from "@/hooks/useRecovery";
import {
  buildContextHeader,
  type LocalWorkspaceContext,
} from "@/lib/context-builder";
import {
  deleteChatConversation,
  listChatConversations,
  saveChatConversation,
} from "@/services/chat.service";
import { listAnalysisHistory } from "@/services/history.service";
import { sendMaxChatMessage } from "@/services/max.service";
import type {
  ChatConversation,
  ChatMessageItem,
  ChatToolTrace,
  ContextHeader,
  MaxMode,
} from "@/types/chat";

export interface ChatContextValue {
  conversations: ChatConversation[];
  activeConversation: ChatConversation | null;
  activeConversationId: string | null;
  mode: MaxMode;
  isOpen: boolean;
  isExpanded: boolean;
  showHistory: boolean;
  isStreaming: boolean;
  isLoadingHistory: boolean;
  error: string | null;
  contextHeader: ContextHeader;
  datasetMismatchNotice: string | null;
  setMode: (mode: MaxMode) => void;
  openChat: () => void;
  closeChat: () => void;
  minimizeChat: () => void;
  toggleChat: () => void;
  toggleExpanded: () => void;
  toggleHistory: () => void;
  setShowHistory: (show: boolean) => void;
  startNewChat: (overrideMode?: MaxMode) => void;
  selectConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  regenerateLastResponse: () => Promise<void>;
  clearError: () => void;
}

export const ChatContext = createContext<ChatContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function deriveTitle(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, " ").trim();
  if (cleaned.length <= 42) return cleaned;
  return `${cleaned.slice(0, 39)}...`;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const { result: analysis, activeHistoryId } = useAnalysis();
  const { metadata: datasetMeta, records } = useDataset();
  const { candidates: recoveryCandidates } = useRecovery();

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [manualMode, setManualMode] = useState<MaxMode | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyCount, setHistoryCount] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const effectiveMode: MaxMode =
    manualMode ?? (analysis ? "intelligence" : "general");

  const workspaceContext = useMemo<LocalWorkspaceContext>(
    () => ({
      currentPage: pathname,
      analysis,
      datasetMeta,
      datasetRecordCount: records.length,
      activeHistoryId,
      recoveryCandidates,
    }),
    [
      pathname,
      analysis,
      datasetMeta,
      records.length,
      activeHistoryId,
      recoveryCandidates,
    ]
  );

  const contextHeader = useMemo(
    () => buildContextHeader(workspaceContext, historyCount),
    [workspaceContext, historyCount]
  );

  useEffect(() => {
    let active = true;
    listChatConversations()
      .then((list) => {
        if (!active) return;
        setConversations(list);
      })
      .catch(() => {
        // Ignore IndexedDB unavailability
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;
    listAnalysisHistory()
      .then((entries) => {
        if (active) setHistoryCount(entries.length);
      })
      .catch(() => {
        if (active) setHistoryCount(0);
      });
    return () => {
      active = false;
    };
  }, [analysis]);

  const prevDatasetStampRef = useRef<string | null>(null);

  useEffect(() => {
    const currentStamp = datasetMeta?.loadedAt ?? null;
    if (
      prevDatasetStampRef.current !== null &&
      currentStamp !== null &&
      prevDatasetStampRef.current !== currentStamp
    ) {
      // New dataset uploaded: detach active stale conversation so next message starts fresh with the new dataset
      setActiveConversationId((currentActiveId) => {
        const currentConv = conversations.find((c) => c.id === currentActiveId);
        if (currentConv && currentConv.datasetName !== datasetMeta?.fileName) {
          return null;
        }
        return currentActiveId;
      });
    }
    prevDatasetStampRef.current = currentStamp;
  }, [datasetMeta?.loadedAt, datasetMeta?.fileName, conversations]);

  const activeConversation = useMemo(
    () =>
      conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const datasetMismatchNotice = useMemo(() => {
    if (!activeConversation || !activeConversation.messages.length) {
      return null;
    }
    const convDataset = activeConversation.datasetName;
    const currentDataset = contextHeader.datasetName;
    if (
      convDataset &&
      currentDataset &&
      convDataset !== currentDataset &&
      activeConversation.datasetContextId !== contextHeader.analysisId
    ) {
      return `Conversation started with "${convDataset}". Current dataset is "${currentDataset}". Start a new chat to keep analyses separate.`;
    }
    return null;
  }, [activeConversation, contextHeader]);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => {
    setIsOpen(false);
    setShowHistory(false);
  }, []);
  const minimizeChat = useCallback(() => {
    setIsOpen(false);
  }, []);
  const toggleChat = useCallback(() => setIsOpen((prev) => !prev), []);
  const toggleExpanded = useCallback(
    () => setIsExpanded((prev) => !prev),
    []
  );
  const toggleHistory = useCallback(
    () => setShowHistory((prev) => !prev),
    []
  );

  const setMode = useCallback(
    (nextMode: MaxMode) => {
      setManualMode(nextMode);
      if (activeConversationId) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversationId ? { ...c, mode: nextMode } : c
          )
        );
      }
    },
    [activeConversationId]
  );

  const startNewChat = useCallback((overrideMode?: MaxMode) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setError(null);
    setShowHistory(false);
    setActiveConversationId(null);
    if (overrideMode) {
      setManualMode(overrideMode);
    }
  }, []);

  const selectConversation = useCallback((id: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setError(null);
    setActiveConversationId(id);
    setShowHistory(false);
  }, []);

  const renameConversation = useCallback(
    async (id: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      let updatedTarget: ChatConversation | null = null;
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          updatedTarget = {
            ...c,
            title: trimmed,
            updatedAt: new Date().toISOString(),
          };
          return updatedTarget;
        })
      );

      if (updatedTarget) {
        await saveChatConversation(updatedTarget).catch(() => {});
      }
    },
    []
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      setConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== id);
        if (activeConversationId === id) {
          setActiveConversationId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
      await deleteChatConversation(id).catch(() => {});
    },
    [activeConversationId]
  );

  const clearAllHistory = useCallback(async () => {
    const ids = conversations.map((c) => c.id);
    setConversations([]);
    setActiveConversationId(null);
    setShowHistory(false);
    await Promise.all(
      ids.map((id) => deleteChatConversation(id).catch(() => {}))
    );
  }, [conversations]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversationId
          ? {
              ...conv,
              messages: conv.messages.map((m) =>
                m.isStreaming ? { ...m, isStreaming: false } : m
              ),
            }
          : conv
      )
    );
  }, [activeConversationId]);

  const executeChatTurn = useCallback(
    async (
      targetConv: ChatConversation,
      messagesToSend: ChatMessageItem[],
      assistantMsgId: string
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setError(null);

      try {
        const filtered = messagesToSend.filter(
          (m) => !m.isError && m.content.trim().length > 0
        );
        const boundedTurns: Array<{ role: "user" | "assistant"; content: string }> = [];
        let totalChars = 0;
        for (let idx = filtered.length - 1; idx >= 0 && boundedTurns.length < 12; idx -= 1) {
          const item = filtered[idx];
          if (totalChars + item.content.length > 12_000 && boundedTurns.length > 0) {
            break;
          }
          totalChars += item.content.length;
          boundedTurns.unshift({ role: item.role, content: item.content });
        }

        const { fullText, traces } = await sendMaxChatMessage({
          messages: boundedTurns,
          mode: targetConv.mode,
          contextHeader,
          workspaceContext,
          signal: controller.signal,
          onDelta: (chunk) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === targetConv.id
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, content: m.content + chunk }
                          : m
                      ),
                    }
                  : c
              )
            );
          },
          onToolTrace: (trace: ChatToolTrace) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === targetConv.id
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId
                          ? {
                              ...m,
                              toolTraces: [...(m.toolTraces ?? []), trace],
                            }
                          : m
                      ),
                    }
                  : c
              )
            );
          },
        });

        const finalText =
          fullText.trim() ||
          "I completed the request, though no text response was returned.";

        let finalizedConv: ChatConversation | null = null;
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== targetConv.id) return c;
            finalizedConv = {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: c.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: finalText,
                      toolTraces: traces,
                      isStreaming: false,
                    }
                  : m
              ),
            };
            return finalizedConv;
          })
        );

        if (finalizedConv) {
          await saveChatConversation(finalizedConv).catch(() => {});
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to generate response from Gemini.";
        setError(message);

        let erroredConv: ChatConversation | null = null;
        setConversations((prev) =>
          prev.map((c) => {
            if (c.id !== targetConv.id) return c;
            erroredConv = {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: c.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: m.content.trim()
                        ? `${m.content}\n\n[Interrupted: ${message}]`
                        : message,
                      isStreaming: false,
                      isError: !m.content.trim(),
                    }
                  : m
              ),
            };
            return erroredConv;
          })
        );
        if (erroredConv) {
          await saveChatConversation(erroredConv).catch(() => {});
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [contextHeader, workspaceContext]
  );

  const sendMessage = useCallback(
    async (rawContent: string) => {
      const content = rawContent.trim();
      if (!content || isStreaming) return;

      const now = new Date().toISOString();
      const userMsg: ChatMessageItem = {
        id: makeId("msg"),
        role: "user",
        content,
        createdAt: now,
        mode: effectiveMode,
      };
      const assistantMsg: ChatMessageItem = {
        id: makeId("msg"),
        role: "assistant",
        content: "",
        createdAt: now,
        mode: effectiveMode,
        toolTraces: [],
        isStreaming: true,
      };

      let targetConv: ChatConversation;
      if (activeConversation) {
        targetConv = {
          ...activeConversation,
          updatedAt: now,
          mode: effectiveMode,
          messages: [...activeConversation.messages, userMsg, assistantMsg],
        };
        setConversations((prev) =>
          prev.map((c) => (c.id === targetConv.id ? targetConv : c))
        );
      } else {
        targetConv = {
          id: makeId("chat"),
          title: deriveTitle(content),
          createdAt: now,
          updatedAt: now,
          mode: effectiveMode,
          datasetContextId: contextHeader.analysisId,
          datasetName: contextHeader.datasetName,
          messages: [userMsg, assistantMsg],
        };
        setConversations((prev) => [targetConv, ...prev]);
        setActiveConversationId(targetConv.id);
      }

      setShowHistory(false);
      await executeChatTurn(
        targetConv,
        targetConv.messages.slice(0, -1),
        assistantMsg.id
      );
    },
    [
      activeConversation,
      contextHeader.analysisId,
      contextHeader.datasetName,
      effectiveMode,
      executeChatTurn,
      isStreaming,
    ]
  );

  const regenerateLastResponse = useCallback(async () => {
    if (!activeConversation || isStreaming) return;

    const msgs = [...activeConversation.messages];
    const last = msgs[msgs.length - 1];
    const trimmed = last?.role === "assistant" ? msgs.slice(0, -1) : msgs;
    const hasUserPrompt = trimmed.some((m) => m.role === "user");
    if (!hasUserPrompt) return;

    const now = new Date().toISOString();
    const assistantMsg: ChatMessageItem = {
      id: makeId("msg"),
      role: "assistant",
      content: "",
      createdAt: now,
      mode: activeConversation.mode,
      toolTraces: [],
      isStreaming: true,
    };

    const updatedConv: ChatConversation = {
      ...activeConversation,
      updatedAt: now,
      messages: [...trimmed, assistantMsg],
    };

    setConversations((prev) =>
      prev.map((c) => (c.id === updatedConv.id ? updatedConv : c))
    );

    await executeChatTurn(updatedConv, trimmed, assistantMsg.id);
  }, [activeConversation, executeChatTurn, isStreaming]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<ChatContextValue>(
    () => ({
      conversations,
      activeConversation,
      activeConversationId,
      mode: effectiveMode,
      isOpen,
      isExpanded,
      showHistory,
      isStreaming,
      isLoadingHistory,
      error,
      contextHeader,
      datasetMismatchNotice,
      setMode,
      openChat,
      closeChat,
      minimizeChat,
      toggleChat,
      toggleExpanded,
      toggleHistory,
      setShowHistory,
      startNewChat,
      selectConversation,
      renameConversation,
      deleteConversation,
      clearAllHistory,
      sendMessage,
      stopGeneration,
      regenerateLastResponse,
      clearError,
    }),
    [
      conversations,
      activeConversation,
      activeConversationId,
      effectiveMode,
      isOpen,
      isExpanded,
      showHistory,
      isStreaming,
      isLoadingHistory,
      error,
      contextHeader,
      datasetMismatchNotice,
      setMode,
      openChat,
      closeChat,
      minimizeChat,
      toggleChat,
      toggleExpanded,
      toggleHistory,
      startNewChat,
      selectConversation,
      renameConversation,
      deleteConversation,
      clearAllHistory,
      sendMessage,
      stopGeneration,
      regenerateLastResponse,
      clearError,
    ]
  );

  return (
    <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
  );
}
