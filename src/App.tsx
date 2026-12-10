import { useEffect, useState } from "react";
import { getRun, listRuns } from "./api";
import type { RunEvent, RunListEntry } from "./types/events";

/**
 * Deliberately bare placeholder: a run picker and the raw event list.
 * Replace or restructure any of this.
 */
export function App() {
  const [runs, setRuns] = useState<RunListEntry[]>([]);
  const [selected, setSelected] = useState<RunListEntry | null>(null);
  const [events, setEvents] = useState<RunEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listRuns()
      .then((list) => setRuns(list.runs))
      .catch((e: unknown) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    getRun(selected)
      .then((run) => !cancelled && setEvents(run.events))
      .catch((e: unknown) => !cancelled && setError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [selected]);

  return (
    <main>
      <h1>Workflow runs</h1>
      {error && <p className="error">{error}</p>}
      <label>
        Run{" "}
        <select
          value={selected?.runId ?? ""}
          onChange={(e) => setSelected(runs.find((r) => r.runId === e.target.value) ?? null)}
        >
          <option value="">Choose a run</option>
          {runs.map((r) => (
            <option key={r.runId} value={r.runId}>
              {r.workflow} {r.version} · {r.runId} · {r.status}
              {r.parentRunId ? ` (child of ${r.parentRunId})` : ""}
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>timestamp</th>
              <th>type</th>
              <th>step</th>
              <th>event</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>{e.id}</td>
                <td>{e.timestamp}</td>
                <td>{e.type}</td>
                <td>{"stepId" in e ? e.stepId : ""}</td>
                <td>
                  <details>
                    <summary>raw</summary>
                    <pre>{JSON.stringify(e, null, 2)}</pre>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
