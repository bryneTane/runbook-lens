import type { RunListEntry } from "../types/events";

/** A run and the runs that started it, from the top-level run down to this one. */
export function lineage(runs: RunListEntry[], runId: string): RunListEntry[] {
  const byId = new Map(runs.map((r) => [r.runId, r]));
  const chain: RunListEntry[] = [];
  for (let entry = byId.get(runId); entry; entry = entry.parentRunId ? byId.get(entry.parentRunId) : undefined) {
    chain.unshift(entry);
  }
  return chain;
}
