"use client";

import { cn } from "@/lib/utils/cn";
import { usePlaygroundUiStore } from "@/lib/stores/playground-ui-store";
import type { QueryStep } from "@/lib/playground/query-steps";

export type StepNavigatorStep = Pick<
  QueryStep,
  "stepNumber" | "clause" | "badge" | "nodeType" | "title"
>;

export interface StepNavigatorProps {
  steps: StepNavigatorStep[];
}

function resolveStageName(step: StepNavigatorStep): string {
  const candidates = [
    step.clause.trim().toUpperCase(),
    (step.nodeType ?? "").trim().toUpperCase(),
    step.badge.trim().toUpperCase(),
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    if (candidate.includes("GROUP BY") || candidate.includes("GROUP_BY")) {
      return "GROUP BY";
    }
    if (candidate.includes("ORDER BY") || candidate.includes("ORDER_BY")) {
      return "ORDER BY";
    }
    if (candidate.includes("HAVING")) {
      return "HAVING";
    }
    if (candidate.includes("JOIN")) {
      return "JOIN";
    }
    if (candidate.includes("WHERE")) {
      return "WHERE";
    }
    if (candidate.includes("DISTINCT")) {
      return "DISTINCT";
    }
    if (candidate.includes("LIMIT")) {
      return "LIMIT";
    }
    if (candidate.includes("UNION")) {
      return "UNION";
    }
    if (candidate.includes("FROM") || candidate === "TABLE") {
      return "FROM";
    }
    if (candidate.includes("SELECT")) {
      return "SELECT";
    }
    if (candidate.includes("RESULT")) {
      return "RESULT";
    }
  }

  return (
    step.clause.trim().toUpperCase() ||
    step.badge.trim().toUpperCase() ||
    "STEP"
  );
}

export function formatStepPillLabel(step: StepNavigatorStep): string {
  const prefix = String(step.stepNumber).padStart(2, "0");
  return `${prefix} ${resolveStageName(step)}`;
}

export function StepNavigator({ steps }: StepNavigatorProps) {
  const activeStep = usePlaygroundUiStore(
    (state) => state.activeVisualizationStepId,
  );
  const setActiveStep = usePlaygroundUiStore(
    (state) => state.setActiveVisualizationStepId,
  );

  const handleSelect = (step: number | null) => {
    setActiveStep(step);

    if (step !== null) {
      const el = document.getElementById(`query-step-${step}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs select-none">
      <span className="text-black/60 font-bold hidden sm:inline mr-0.5 uppercase tracking-wide text-[11px]">
        Lompat ke Tahapan:
      </span>

      <button
        type="button"
        onClick={() => handleSelect(null)}
        className={cn(
          "px-3 py-1 font-bold uppercase border-2 border-[#111111] cursor-pointer transition-all text-xs",
          activeStep === null
            ? "bg-[#FFD600] text-[#111111] font-black shadow-[3px_3px_0px_0px_#111111] -translate-x-0.5 -translate-y-0.5"
            : "bg-white text-[#111111] shadow-[2px_2px_0px_0px_#111111] hover:bg-[#F7F7F2] hover:-translate-x-0.5 hover:-translate-y-0.5",
        )}
      >
        Semua (All)
      </button>

      {steps.map((step) => {
        const stepNum = step.stepNumber;
        const label = formatStepPillLabel(step);

        return (
          <button
            key={stepNum}
            type="button"
            onClick={() => handleSelect(stepNum)}
            className={cn(
              "px-3 py-1 font-bold uppercase border-2 border-[#111111] cursor-pointer transition-all text-xs",
              activeStep === stepNum
                ? "bg-[#FFD600] text-[#111111] font-black shadow-[3px_3px_0px_0px_#111111] -translate-x-0.5 -translate-y-0.5"
                : "bg-white text-[#111111] shadow-[2px_2px_0px_0px_#111111] hover:bg-[#F7F7F2] hover:-translate-x-0.5 hover:-translate-y-0.5",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
