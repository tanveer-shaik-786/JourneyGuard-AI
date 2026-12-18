"use client";

import { useContext } from "react";
import { ChatContext, type ChatContextValue } from "@/context/ChatContext";

export function useMax(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useMax must be used inside ChatProvider.");
  }
  return ctx;
}
