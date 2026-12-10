import { QueryClient, queryOptions } from "@tanstack/react-query";
import { buildRunView } from "../domain/runView";
import type { RunTree } from "../domain/runTree";
import { fetchEvalDataset, fetchEvalExperiments, fetchRunFile, fetchRunList } from "./client";

// Recorded runs never change, so nothing is refetched. With a live backend, only finished runs would keep
// staleTime Infinity; a running one would receive its new events through the cache (see README).
// A missing run will not appear by asking again; a network error might.
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        retry: (failures, error) => !(error instanceof RunNotFoundError) && failures < 1,
      },
    },
  });

export const runListQuery = queryOptions({
  queryKey: ["runs"],
  queryFn: ({ signal }) => fetchRunList(signal),
});

export class RunNotFoundError extends Error {
  constructor(runId: string) {
    super(`No run with id ${runId}`);
  }
}

/** One run file, by id. Child runs share this cache whether they are opened alone or inside their parent. */
export const runFileQuery = (client: QueryClient, runId: string) =>
  queryOptions({
    queryKey: ["run", runId],
    queryFn: async ({ signal }) => {
      const list = await client.ensureQueryData(runListQuery);
      const entry = list.runs.find((r) => r.runId === runId);
      if (!entry) throw new RunNotFoundError(runId);
      return fetchRunFile(entry, signal);
    },
  });

/** A run with every child run its steps started, recursively. */
export const runTreeQuery = (client: QueryClient, runId: string) =>
  queryOptions({
    queryKey: ["runTree", runId],
    queryFn: async (): Promise<RunTree> => {
      const load = async (id: string): Promise<RunTree> => {
        const view = buildRunView(await client.ensureQueryData(runFileQuery(client, id)));
        const childIds = view.steps.flatMap((s) => (s.childRunId ? [s.childRunId] : []));
        return { view, children: await Promise.all(childIds.map(load)) };
      };
      return load(runId);
    },
  });

export const evalsQuery = queryOptions({
  queryKey: ["evals"],
  queryFn: async ({ signal }) => {
    const [dataset, file] = await Promise.all([fetchEvalDataset(signal), fetchEvalExperiments(signal)]);
    return { dataset, experiments: file.experiments };
  },
});
