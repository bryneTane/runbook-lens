import { Link } from "react-router";
import { durationMs, formatDuration, formatTime, formatUsd } from "../../domain/format";
import { totalCost, type RunTree } from "../../domain/runTree";
import type { Attempt, RunView, Step } from "../../domain/runView";
import { DataView } from "../../ui/DataView";
import { KindTag } from "../../ui/KindTag";
import { StatusBadge } from "../../ui/StatusBadge";
import { useRunSearchParams } from "./useRunSearchParams";
import styles from "./StepDetail.module.css";

const OUTCOME_LABELS: Record<Attempt["outcome"], string> = {
  running: "Running",
  succeeded: "Succeeded",
  retried: "Failed, retried",
  failed: "Failed, gave up",
};

/** Why a step ended as it did: each attempt, its error and cost, what the agent did, what a person decided. */
export function StepDetail({ run, step, tree }: { run: RunView; step: Step; tree: RunTree }) {
  const { select } = useRunSearchParams();
  const child = tree.children.find((c) => c.view.runId === step.childRunId);

  return (
    <aside aria-labelledby="detail-title" className={styles.panel}>
      <header className={styles.head}>
        <h2 id="detail-title" className={styles.title}>
          {step.name}
        </h2>
        <button type="button" className={styles.close} onClick={() => select(null)} aria-label="Close step details">
          ✕
        </button>
      </header>
      <p className={styles.meta}>
        <KindTag type={step.type} /> <StatusBadge status={step.status} /> in <code>{run.runId}</code> ·{" "}
        {formatTime(step.startedAt)} · {formatDuration(durationMs(step.startedAt, step.endedAt))}
      </p>

      {step.human && (
        <section className={styles.block}>
          <h3>Question to a person</h3>
          <p>{step.human.question}</p>
          <p className={styles.muted}>
            Options: {step.human.options.join(", ")}. Asked {step.human.assignedTo}; without an answer within{" "}
            {formatDuration(step.human.timeoutSeconds * 1000)}, the run would have taken{" "}
            <strong>{step.human.onTimeout}</strong>.
          </p>
          {step.human.decision ? (
            <p>
              Decided <strong>{step.human.decision}</strong> by {step.human.decidedBy}
              {step.endedAt && <> at {formatTime(step.endedAt)}</>}
              {step.human.note && <>: “{step.human.note}”</>}
            </p>
          ) : (
            <p className={styles.waiting}>Still waiting for an answer.</p>
          )}
        </section>
      )}

      {child && (
        <section className={styles.block}>
          <h3>Child run</h3>
          <p>
            <Link to={`/runs/${child.view.runId}`}>
              {child.view.workflow} {child.view.version} · {child.view.runId}
            </Link>{" "}
            <StatusBadge status={child.view.status} />, cost {formatUsd(totalCost(child).usd)}
          </p>
        </section>
      )}

      {step.attempts.length > 0 && (
        <section className={styles.block}>
          <h3>Attempts</h3>
          {sameErrorEveryTime(step) && (
            <p className={styles.error}>
              Failed {step.attempts.length} times with the same error: retrying did not help, the cause is probably in
              the input below.
            </p>
          )}
          <ol className={styles.attempts}>
            {step.attempts.map((attempt) => (
              <AttemptItem key={attempt.number} attempt={attempt} run={run} />
            ))}
          </ol>
        </section>
      )}

      <section className={styles.block} aria-labelledby="detail-output">
        <h3 id="detail-output">Output</h3>
        <DataView value={step.output} />
      </section>
      <details className={styles.block} open={step.status === "failed"}>
        <summary>Input</summary>
        <DataView value={step.input} />
      </details>
    </aside>
  );
}

function AttemptItem({ attempt, run }: { attempt: Attempt; run: RunView }) {
  const agentRun = attempt.agentRunId ? run.agentRuns[attempt.agentRunId] : undefined;
  return (
    <li className={styles.attempt}>
      <p>
        <strong>Attempt {attempt.number}</strong>{" "}
        <span className={styles[attempt.outcome]}>{OUTCOME_LABELS[attempt.outcome]}</span> ·{" "}
        {formatDuration(durationMs(attempt.startedAt, attempt.endedAt))}
        {attempt.cost && <> · {formatUsd(attempt.cost.usd)}</>}
        {attempt.model && <> · {attempt.model}</>}
      </p>
      {attempt.error && (
        <p className={styles.error}>
          {attempt.error.type}: {attempt.error.message}
          {attempt.error.retryable !== undefined && (
            <> (marked {attempt.error.retryable ? "retryable" : "not retryable"} by the workflow)</>
          )}
        </p>
      )}
      {agentRun && (
        <details>
          <summary>
            What the agent did ({agentRun.actions.length} actions, {agentRun.agent} {agentRun.agentVersion})
          </summary>
          <ol className={styles.actions}>
            {agentRun.actions.map((action, i) => (
              <li key={i}>
                <span className={styles.muted}>{action.at.slice(11, 19)}</span> <code>{action.action}</code>{" "}
                {action.detail}
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}

function sameErrorEveryTime(step: Step) {
  const types = step.attempts.map((a) => a.error?.type);
  return step.status === "failed" && step.attempts.length > 1 && types.every((t) => t !== undefined && t === types[0]);
}
