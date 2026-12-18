"use client";

import { forwardRef } from "react";
import { MessageSquare, X } from "lucide-react";
import styles from "./ChatLauncher.module.css";

interface ChatLauncherProps {
  isOpen: boolean;
  onClick: () => void;
}

const ChatLauncher = forwardRef<HTMLButtonElement, ChatLauncherProps>(
  function ChatLauncher({ isOpen, onClick }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        className={`${styles.launcher} ${
          isOpen ? styles.launcherOpen : ""
        }`}
        aria-label={
          isOpen ? "Close Max AI Assistant" : "Open Max AI Assistant"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        {isOpen ? (
          <X size={22} strokeWidth={2} />
        ) : (
          <MessageSquare size={22} strokeWidth={2} />
        )}
      </button>
    );
  }
);

export default ChatLauncher;
