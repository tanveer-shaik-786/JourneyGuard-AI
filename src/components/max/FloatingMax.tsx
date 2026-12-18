"use client";

import { useEffect, useRef } from "react";
import { useMax } from "@/hooks/useMax";
import ChatLauncher from "@/components/max/ChatLauncher";
import ChatWindow from "@/components/max/ChatWindow";
import styles from "./FloatingMax.module.css";

export default function FloatingMax() {
  const { isOpen, toggleChat, closeChat } = useMax();
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  // Close on Escape and restore focus to the launcher button
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      launcherRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeChat();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeChat]);

  return (
    <div className={`${styles.floatingRoot} no-print`}>
      {isOpen && <ChatWindow />}
      <ChatLauncher
        ref={launcherRef}
        isOpen={isOpen}
        onClick={toggleChat}
      />
    </div>
  );
}
