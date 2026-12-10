import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { runListQuery } from "../../api/queries";
import type { RunListEntry } from "../../types/events";
import styles from "./RunBreadcrumb.module.css";

/** Where this run sits: the run list, then each parent run down to this one. */
export function RunBreadcrumb({ runId }: { runId: string }) {
  const list = useQuery(runListQuery).data;
  const byId = new Map(list?.runs.map((r) => [r.runId, r]));
  const chain: RunListEntry[] = [];
  for (let entry = byId.get(runId); entry; entry = entry.parentRunId ? byId.get(entry.parentRunId) : undefined) {
    chain.unshift(entry);
  }

  return (
    <nav aria-label="Breadcrumb">
      <ol className={styles.trail}>
        <li>
          <Link to="/runs">Runs</Link>
        </li>
        {chain.map((entry) => (
          <li key={entry.runId}>
            {entry.runId === runId ? (
              <span aria-current="page">
                {entry.workflow} {entry.version}
              </span>
            ) : (
              <Link to={`/runs/${entry.runId}`}>
                {entry.workflow} {entry.version}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
