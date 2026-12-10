import { useCallback } from "react";
import { useSearchParams } from "react-router";

export type StepFilter = "all" | "attention";

/** The selected step and the filter live in the URL, so a link shows the FDE exactly what they saw. */
export function useRunSearchParams() {
  const [params, setParams] = useSearchParams();
  const filter: StepFilter = params.get("filter") === "attention" ? "attention" : "all";
  const selected = params.get("step");
  const update = useCallback(
    (key: string, value: string | null) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === null) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: key === "filter" },
      ),
    [setParams],
  );
  const setFilter = useCallback((f: StepFilter) => update("filter", f === "all" ? null : f), [update]);
  const select = useCallback((key: string | null) => update("step", key), [update]);
  return { filter, selected, setFilter, select };
}

export const stepKey = (runId: string, stepId: string) => `${runId}:${stepId}`;

export function parseStepKey(key: string | null): { runId: string; stepId: string } | null {
  const separator = key?.indexOf(":") ?? -1;
  if (key === null || separator < 0) return null;
  return { runId: key.slice(0, separator), stepId: key.slice(separator + 1) };
}
