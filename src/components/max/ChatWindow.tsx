"use client";

import { useEffect, useRef } from "react";
import { AlertCircle, AlertTriangle, ArrowUpRight } from "lucide-react";
import { useMax } from "@/hooks/useMax";
import { getSuggestedQuestions } from "@/lib/max-prompts";
import ChatHeader from "@/components/max/ChatHeader";
import ChatHistory from "@/components/max/ChatHistory";
import ChatInput from "@/components/max/ChatInput";
import ChatMessage from "@/components/max/ChatMessage";
import styles from "./ChatWindow.module.css";

export default function ChatWindow() {
  const {
    conversations,
    activeConversation,
    activeConversationId,
    mode,
    isExpanded,
    showHistory,
    isStreaming,
    isLoadingHistory,
    error,
    contextHeader,
    datasetMismatchNotice,
    setMode,
    closeChat,
    minimizeChat,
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
  } = useMax();

  const endRef = useRef<HTMLDivElement | null>(null);
  const messages = activeConversation?.messages ?? [];
  const lastContent = messages[messages.length - 1]?.content ?? "";

  useEffect(() => {
    if (!showHistory) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [showHistory, messages.length, lastContent]);

  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  const suggestions = getSuggestedQuestions(contextHeader);

  return (
    <section
      className={`${styles.window} ${
        isExpanded ? styles.windowExpanded : ""
      }`}
      role="dialog"
      aria-label="Max AI Assistant chat window"
    >
      <ChatHeader
        contextHeader={contextHeader}
        isExpanded={isExpanded}
        showHistory={showHistory}
        onNewChat={() => startNewChat()}
        onToggleHistory={toggleHistory}
        onToggleExpanded={toggleExpanded}
        onMinimize={minimizeChat}
        onClose={closeChat}
      />

      {datasetMismatchNotice && !showHistory && (
        <div className={styles.warningBar}>
          <AlertTriangle size={13} className={styles.warnIcon} />
          <span className={styles.warnText}>{datasetMismatchNotice}</span>
          <button
            type="button"
            className={styles.newChatLink}
            onClick={() => startNewChat("intelligence")}
          >
            New chat
          </button>
        </div>
      )}

      {error && (
        <div className={styles.errorBar} role="alert">
          <AlertCircle size={13} />
          <span>{error}</span>
          <button
            type="button"
            className={styles.dismissBtn}
            onClick={clearError}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className={styles.body}>
        {showHistory ? (
          <ChatHistory
            conversations={conversations}
            activeId={activeConversationId}
            isLoading={isLoadingHistory}
            onNewChat={() => startNewChat()}
            onSelect={selectConversation}
            onRename={renameConversation}
            onDelete={deleteConversation}
            onClearAll={clearAllHistory}
          />
        ) : messages.length === 0 ? (
          <div className={styles.welcome}>
            <div className={styles.welcomeBadge} aria-hidden="true">
              M
            </div>
            <h2 className={styles.welcomeTitle}>Hi, I&apos;m Max.</h2>
            <p className={styles.welcomeSub}>
              Your AI assistant for customer journey intelligence. How can I
              help you today?
            </p>

            {!contextHeader.hasActiveAnalysis && (
              <p className={styles.noDatasetNote}>
                No analyzed dataset is active yet. I can still answer general
                analytics and ML questions; dataset-specific answers require an
                analyzed dataset.
              </p>
            )}

            <div className={styles.suggestionsList}>
              {suggestions.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className={styles.suggestionBtn}
                  onClick={() => void sendMessage(prompt)}
                >
                  <span>{prompt}</span>
                  <ArrowUpRight size={13} className={styles.suggestionIcon} />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.messagesList}>
            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                isLastAssistant={msg.id === lastAssistantId}
                isStreaming={isStreaming}
                onRegenerate={() => void regenerateLastResponse()}
              />
            ))}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {!showHistory && (
        <ChatInput
          mode={mode}
          isStreaming={isStreaming}
          compact
          onModeChange={setMode}
          onSend={(text) => void sendMessage(text)}
          onStop={stopGeneration}
        />
      )}
    </section>
  );
}
