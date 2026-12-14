"use client";

import {
  Sparkles,
  CheckCircle2,
  BrainCircuit,
} from "lucide-react";

interface AIInsightsProps {
  summary: string;
  recommendations: string[];
}

export default function AIInsights({
  summary,
  recommendations,
}: AIInsightsProps) {
  return (
    <section className="glass relative overflow-hidden p-6">
      <div
        className="
          pointer-events-none absolute -right-20 -top-20
          h-64 w-64 rounded-full bg-violet-500/10 blur-3xl
        "
      />

      <div className="relative">
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-12 w-12 items-center justify-center
              rounded-2xl bg-violet-500/15
            "
          >
            <BrainCircuit size={25} className="text-primary" />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Intelligent analysis
            </h2>
            <p className="text-muted text-xs">
              Synthetic analysis · AI integration pending
            </p>
          </div>
        </div>

        <div
          className="
            mt-5 rounded-2xl border border-violet-500/15
            bg-violet-500/5 p-5
          "
        >
          <div className="mb-3 flex items-center gap-2">
            <Sparkles size={16} className="text-primary" />
            <span className="text-primary text-sm font-medium">
              Analysis summary
            </span>
          </div>

          <p className="text-muted text-sm leading-7">
            {summary}
          </p>
        </div>

        <h3 className="mb-4 mt-6 text-sm font-semibold">
          Recommended recovery strategies
        </h3>

        <div className="space-y-3">
          {recommendations.map((recommendation, index) => (
            <div
              key={index}
              className="
                flex items-start gap-3 rounded-xl
                bg-emerald-500/5 p-3
              "
            >
              <CheckCircle2
                size={17}
                className="mt-0.5 shrink-0 text-emerald-400"
              />
              <p className="text-sm leading-6">
                {recommendation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
