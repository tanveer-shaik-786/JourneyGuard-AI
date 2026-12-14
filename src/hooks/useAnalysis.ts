"use client";

import { useContext } from "react";
import {
  AnalysisContext,
  type AnalysisContextValue,
} from "@/context/AnalysisContext";

export function useAnalysis(): AnalysisContextValue {
  const context = useContext(AnalysisContext);

  if (!context) {
    throw new Error(
      "useAnalysis must be used within an AnalysisProvider."
    );
  }

  return context;
}
