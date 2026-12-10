import { Link } from "react-router";
import { durationMs, formatDuration, formatTime, formatUsd } from "../../domain/format";
import { attention, flatten, totalCost, type RunTree } from "../../domain/runTree";
import { DiscrepancyCard } from "./DiscrepancyCard";
import { EvalBanner } from "../evals/EvalBanner";
import { DataView } from "../../ui/DataView";
import { StatusBadge } from "../../ui/StatusBadge";
import { useRunSearchParams } from "./useRunSearchParams";
import styles from "./RunSummary.module.css";

/** What happened, what it cost, and whether a "completed" status is hiding something. */
export function RunSummary({ tree }: { tree: RunTree }) {
  const run = tree.view;
  const a = attention(tree);
  const cost = totalCost(tree);
  const { setFilter } = useRunSearchParams();
  const humanSteps = flatten(tree).flatMap((r) => r.steps.filter((s) => s.human?.decision));

  return (
    <section aria-labelledby="run-title" className={styles.summary}>
      <header className={styles.head}>
        <h1 id="run-title" className={styles.title}>
          {run.workflow} <span className={styles.version}>{run.version}</span>
        </h1>
        <StatusBadge status={run.status} />
        <code className={styles.id}>{run.runId}</code>
      </header>
      <p className={styles.meta}>
        {run.startedAt && <>Started {formatTime(run.startedAt)}</>}
        {run.startedAt && <> · took {formatDuration(durationMs(run.startedAt, run.endedAt))}</>}
        {run.parentRunId && (
          <>
            {" "}
            · child run of <Link to={`/runs/${run.parentRunId}`}>{run.parentRunId}</Link>
          </>
        )}
      </p>

      <EvalBanner workflow={run.workflow} version={run.version} />

      <div className={styles.cards}>
        <DiscrepancyCard tree={tree} />
        <article className={styles.card} aria-labelledby="attention-title">
          <h2 id="attention-title">Needs attention</h2>
          {a.failedSteps === 0 && a.retriedSteps === 0 ? (
            <p className={styles.quiet}>No failed or retried steps.</p>
          ) : (
            <>
              <p>
                {a.failedSteps > 0 && <strong className={styles.failed}>{a.failedSteps} failed steps. </strong>}
                {a.retriedSteps > 0 && <span className={styles.retried}>{a.retriedSteps} steps needed a retry.</span>}
              </p>
              <button type="button" className={styles.linkButton} onClick={() => setFilter("attention")}>
                Show only these steps
              </button>
            </>
          )}
        </article>

        <article className={styles.card} aria-labelledby="cost-title">
          <h2 id="cost-title">Cost</h2>
          <p className={styles.big}>{formatUsd(cost.usd)}</p>
          <p className={styles.quiet}>
            {tree.children.length > 0
              ? `Includes ${tree.children.length} child runs. This run alone: ${formatUsd(run.ownCost.usd)}.`
              : "This run has no child runs."}
          </p>
          {a.failedAttemptsUsd > 0 && (
            <p className={styles.quiet}>Spent on attempts that failed: {formatUsd(a.failedAttemptsUsd)}.</p>
          )}
        </article>

        {humanSteps.map((s) => (
          <article key={s.stepId} className={styles.card} aria-label="Human decision">
            <h2>Human decision</h2>
            <p>
              <strong>{s.human?.decision}</strong> by {s.human?.decidedBy}
              {s.endedAt && <> at {formatTime(s.endedAt)}</>}
            </p>
            {s.human?.note && <blockquote className={styles.note}>{s.human.note}</blockquote>}
          </article>
        ))}
      </div>

      <div className={styles.cards}>
        <article className={styles.card} aria-labelledby="outcome-title">
          <h2 id="outcome-title">Outcome</h2>
          {run.error ? (
            <p className={styles.failed}>
              {run.error.type}: {run.error.message}
            </p>
          ) : run.status === "running" ? (
            <p className={styles.quiet}>Not finished yet.</p>
          ) : (
            <DataView value={run.output} />
          )}
        </article>
        <article className={styles.card} aria-labelledby="config-title">
          <h2 id="config-title">Input</h2>
          {run.changelog && (
            <p className={styles.changelog}>
              <strong>What changed in {run.version}:</strong> {run.changelog}
            </p>
          )}
          <details>
            <summary>Show the run's input</summary>
            <DataView value={run.input} />
          </details>
        </article>
      </div>
    </section>
  );
}
