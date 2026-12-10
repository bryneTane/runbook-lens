import type { RunFile, RunList, RunListEntry } from "./types/events";

// Static files served from public/data. There is no backend in this exercise.
const BASE = "/data/";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`GET ${path}: ${res.status}`);
  return (await res.json()) as T;
}

export const listRuns = () => getJson<RunList>("runs.json");
export const getRun = (run: RunListEntry) => getJson<RunFile>(run.file);
