import { useId, type ReactNode } from "react";
import { durationMs, formatDuration, formatTime, formatUsd } from "../../domain/format";
import { attention, flatten, totalCost, type RunTree } from "../../domain/runTree";
import { StatusBadge } from "../../ui/StatusBadge";
import styles from "./RunHeader.module.css";

/** The run at a glance: how it ended and the figures an FDE is asked about first. */
export function RunHeader({ tree }: { tree: RunTree }) {
  const run = tree.view;
  const titleId = useId();
  const { failedSteps, retriedSteps } = attention(tree);
  const decision = flatten(tree)
    .flatMap((r) => r.steps)
    .find((s) => s.human?.decision)?.human;

  return (
    <header aria-labelledby={titleId} className={styles.header}>
      <div className={styles.titleRow}>
        <h1 id={titleId} className={styles.title}>
          {run.workflow} <span className={styles.version}>{run.version}</span>
        </h1>
        <StatusBadge status={run.status} />
        <code className={styles.id}>{run.runId}</code>
      </div>
      <dl className={styles.figures}>
        <Figure label="Started" value={run.startedAt ? formatTime(run.startedAt) : "Not started"} />
        <Figure label="Duration" value={run.startedAt ? formatDuration(durationMs(run.startedAt, run.endedAt)) : "–"} />
        <Figure
          label="Total cost"
          value={<span className="num">{formatUsd(totalCost(tree).usd)}</span>}
          detail={
            tree.children.length > 0
              ? `${formatUsd(run.ownCost.usd)} + ${tree.children.length} child runs`
              : "No child runs"
          }
        />
        <Figure
          label="Steps"
          value={run.steps.length}
          detail={
            failedSteps === 0 && retriedSteps === 0 ? (
              "None failed or retried"
            ) : (
              <>
                {failedSteps > 0 && <span className={styles.failed}>{failedSteps} failed</span>}
                {failedSteps > 0 && retriedSteps > 0 && ", "}
                {retriedSteps > 0 && <span className={styles.retried}>{retriedSteps} retried</span>}
                {tree.children.length > 0 && " incl. child runs"}
              </>
            )
          }
        />
        {decision?.decision && (
          <Figure label="Human decision" value={decision.decision} detail={`by ${decision.decidedBy}`} />
        )}
      </dl>
    </header>
  );
}

function Figure({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className={styles.figure}>
      <dt>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {detail !== undefined && <dd className={styles.detail}>{detail}</dd>}
    </div>
  );
}
