import { Link } from "react-router";
import { durationMs, formatDuration, formatTime, formatUsd } from "../../domain/format";
import { attention, totalCost, type RunTree } from "../../domain/runTree";
import { StatusBadge } from "../../ui/StatusBadge";
import styles from "./RunHeader.module.css";

/** The run in one line: what it is, how it ended, how long it took, what it cost, and what its status hides. */
export function RunHeader({ tree }: { tree: RunTree }) {
  const run = tree.view;
  const { failedSteps, retriedSteps } = attention(tree);

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>
        {run.workflow} <span className={styles.version}>{run.version}</span>
      </h1>
      <StatusBadge status={run.status} />
      <ul className={styles.facts}>
        {run.startedAt && <li>{formatTime(run.startedAt)}</li>}
        {run.startedAt && <li>{formatDuration(durationMs(run.startedAt, run.endedAt))}</li>}
        <li>
          <span className="num">{formatUsd(totalCost(tree).usd)}</span>
          {tree.children.length > 0 && ` incl. ${tree.children.length} child runs`}
        </li>
        <li>
          {failedSteps > 0 && <span className={styles.failed}>{failedSteps} failed</span>}
          {failedSteps > 0 && retriedSteps > 0 && ", "}
          {retriedSteps > 0 && <span className={styles.retried}>{retriedSteps} retried</span>}
          {failedSteps === 0 && retriedSteps === 0 && "No failed or retried steps"}
        </li>
        <li>
          <code>{run.runId}</code>
        </li>
        {run.parentRunId && (
          <li>
            Child of <Link to={`/runs/${run.parentRunId}`}>{run.parentRunId}</Link>
          </li>
        )}
      </ul>
    </header>
  );
}
