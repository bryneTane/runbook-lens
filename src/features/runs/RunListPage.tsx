import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { evalsQuery, runListQuery, runTreeQuery } from "../../api/queries";
import { experimentFor } from "../../domain/evals";
import { formatTime, formatUsd } from "../../domain/format";
import { attention, totalCost } from "../../domain/runTree";
import type { RunListEntry } from "../../types/events";
import { QueryState } from "../../ui/QueryState";
import { StatusBadge } from "../../ui/StatusBadge";
import styles from "./RunListPage.module.css";

/** Which run should I look at? Top-level runs, newest first, with what their status alone would hide. */
export function RunListPage() {
  const runs = useQuery(runListQuery);
  return (
    <section>
      <h1 className={styles.title}>Runs</h1>
      <QueryState query={runs}>
        {(list) => (
          <>
            <p className={styles.client}>Client: {list.client}</p>
            <RunTable runs={list.runs} />
          </>
        )}
      </QueryState>
    </section>
  );
}

function RunTable({ runs }: { runs: RunListEntry[] }) {
  const client = useQueryClient();
  const roots = runs.filter((r) => r.parentRunId === null).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const trees = useQueries({ queries: roots.map((r) => runTreeQuery(client, r.runId)) });
  const experiments = useQuery(evalsQuery).data?.experiments ?? [];

  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">Workflow</th>
          <th scope="col">Started</th>
          <th scope="col">Status</th>
          <th scope="col">Needs attention</th>
          <th scope="col" className="num">
            Cost incl. child runs
          </th>
        </tr>
      </thead>
      <tbody>
        {roots.map((run, i) => {
          const tree = trees[i]?.data;
          const a = tree && attention(tree);
          const children = runs.filter((r) => r.parentRunId === run.runId).length;
          return (
            <tr key={run.runId}>
              <td>
                <Link to={`/runs/${run.runId}`} className={styles.runLink}>
                  {run.workflow} <span className={styles.version}>{run.version}</span>
                </Link>
                <div className={styles.meta}>
                  <code>{run.runId}</code>
                  {children > 0 && ` · ${children} child runs`}
                </div>
              </td>
              <td>{formatTime(run.startedAt)}</td>
              <td>
                <StatusBadge status={run.status} />
              </td>
              <td>
                {experimentFor(experiments, run.workflow, run.version)?.passed === false && (
                  <div className={styles.failed}>
                    <strong>{run.version} failed its evals</strong>
                  </div>
                )}
                {a ? <AttentionSummary failed={a.failedSteps} retried={a.retriedSteps} /> : "…"}
              </td>
              <td className="num">{tree ? formatUsd(totalCost(tree).usd) : "…"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function AttentionSummary({ failed, retried }: { failed: number; retried: number }) {
  if (failed === 0 && retried === 0) return <span className={styles.quiet}>Nothing</span>;
  return (
    <span>
      {failed > 0 && <strong className={styles.failed}>{failed} failed steps</strong>}
      {failed > 0 && retried > 0 && ", "}
      {retried > 0 && <span className={styles.retried}>{retried} retried</span>}
    </span>
  );
}
