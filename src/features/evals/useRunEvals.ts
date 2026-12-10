import { useQuery } from "@tanstack/react-query";
import { evalsQuery, runListQuery } from "../../api/queries";
import { experimentFor } from "../../domain/evals";
import { lineage } from "../../domain/runList";

/**
 * The evals that apply to a run: those of its own workflow version, or else of the nearest run that started it.
 * A child run is part of its parent's workflow, which is the version that was evaluated.
 */
export function useRunEvals(runId: string) {
  const evals = useQuery(evalsQuery).data;
  const runs = useQuery(runListQuery).data?.runs;
  if (!evals || !runs) return undefined;
  for (const entry of lineage(runs, runId).reverse()) {
    const experiment = experimentFor(evals.experiments, entry.workflow, entry.version);
    if (experiment) return { experiment, dataset: evals.dataset, workflow: entry.workflow, version: entry.version };
  }
  return undefined;
}
