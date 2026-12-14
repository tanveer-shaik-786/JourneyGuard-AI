"use client";

import { useContext } from "react";
import {
  RecoveryContext,
  type RecoveryContextValue,
} from "@/context/RecoveryContext";

export function useRecovery(): RecoveryContextValue {
  const context = useContext(RecoveryContext);

  if (!context) {
    throw new Error(
      "useRecovery must be used within a RecoveryProvider."
    );
  }

  return context;
}
