import type { EvalDataset, EvalExperimentsFile } from "../types/evals";
import type { RunFile, RunList, RunListEntry } from "../types/events";

// Static files served from public/data. The types in src/types are the backend contract, so the JSON is cast
// once here instead of being validated: a backend that breaks its own contract is caught by its own tests.
const BASE = "/data/";

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(BASE + path, { signal });
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

export const fetchRunList = (signal?: AbortSignal) => getJson<RunList>("runs.json", signal);
export const fetchRunFile = (entry: RunListEntry, signal?: AbortSignal) => getJson<RunFile>(entry.file, signal);
export const fetchEvalDataset = (signal?: AbortSignal) => getJson<EvalDataset>("evals/dataset.json", signal);
export const fetchEvalExperiments = (signal?: AbortSignal) =>
  getJson<EvalExperimentsFile>("evals/experiments.json", signal);
