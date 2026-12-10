import { useQuery } from "@tanstack/react-query";
import { evalsQuery } from "../../api/queries";
import { experimentFor } from "../../domain/evals";

/** The eval experiment of a workflow version: undefined while loading or when that version was never evaluated. */
export function useEvalExperiment(workflow: string, version: string) {
  const evals = useQuery(evalsQuery);
  return evals.data ? experimentFor(evals.data.experiments, workflow, version) : undefined;
}
