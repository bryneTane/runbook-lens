import { Link } from "react-router";
import { durationMs, formatDuration, formatTime, formatUsd } from "../../domain/format";
import { childTree, totalCost, type RunTree } from "../../domain/runTree";
import type { Attempt, Step } from "../../domain/runView";
import { DataView } from "../../ui/DataView";
import { KindTag } from "../../ui/KindTag";
import { Section } from "../../ui/Section";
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
export function StepDetail({ tree, step }: { tree: RunTree; step: Step }) {
  const { select } = useRunSearchParams();
  const child = childTree(tree, step.childRunId);

  return (
    <div className={styles.detail}>
      <div className={styles.head}>
        <h2 id="panel-title" className={styles.title}>
          {step.name}
        </h2>
        <button type="button" className={styles.back} onClick={() => select(null)}>
          Run overview
        </button>
      </div>
      <p className={styles.meta}>
        <StatusBadge status={step.status} /> <KindTag type={step.type} /> <code>{step.stepId}</code> ·{" "}
        {formatTime(step.startedAt)} · {formatDuration(durationMs(step.startedAt, step.endedAt))}
      </p>

      {step.human && (
        <Section title="Question to a person">
          <p>{step.human.question}</p>
          <p className={styles.muted}>
            Options: {step.human.options.join(", ")}. Asked {step.human.assignedTo}. Without an answer within{" "}
            {formatDuration(step.human.timeoutSeconds * 1000)}, the run takes <strong>{step.human.onTimeout}</strong>.
          </p>
          {step.human.decision ? (
            <p>
              <strong>{step.human.decision}</strong> by {step.human.decidedBy}
              {step.endedAt && <> at {formatTime(step.endedAt)}</>}
              {step.human.note && <>: “{step.human.note}”</>}
            </p>
          ) : (
            <p className={styles.waiting}>Waiting for an answer.</p>
          )}
        </Section>
      )}

      {child && (
        <Section title="Child run">
          <p>
            <Link to={`/runs/${child.view.runId}`}>
              {child.view.workflow} {child.view.version} · {child.view.runId}
            </Link>{" "}
            <StatusBadge status={child.view.status} /> · {formatUsd(totalCost(child).usd)}
          </p>
        </Section>
      )}

      {step.attempts.length > 0 && (
        <Section title="Attempts">
          {sameErrorEveryTime(step) && (
            <p className={styles.error}>
              Failed {step.attempts.length} times with the same error. Retrying did not help: the cause is probably in
              the input.
            </p>
          )}
          <ol className={styles.attempts}>
            {step.attempts.map((attempt) => (
              <AttemptItem key={attempt.number} attempt={attempt} tree={tree} />
            ))}
          </ol>
        </Section>
      )}

      <Section title="Output">
        <DataView value={step.output} />
      </Section>
      <Section title="Input">
        <DataView value={step.input} />
      </Section>
    </div>
  );
}

function AttemptItem({ attempt, tree }: { attempt: Attempt; tree: RunTree }) {
  const agentRun = attempt.agentRunId ? tree.view.agentRuns[attempt.agentRunId] : undefined;
  return (
    <li className={styles.attempt}>
      <p>
        Attempt {attempt.number} · <span className={styles[attempt.outcome]}>{OUTCOME_LABELS[attempt.outcome]}</span> ·{" "}
        {formatDuration(durationMs(attempt.startedAt, attempt.endedAt))}
        {attempt.cost && <> · {formatUsd(attempt.cost.usd)}</>}
        {attempt.model && <> · {attempt.model}</>}
      </p>
      {attempt.error && (
        <p className={styles.error}>
          {attempt.error.type}: {attempt.error.message}
          {attempt.error.retryable !== undefined &&
            ` (marked ${attempt.error.retryable ? "retryable" : "not retryable"} by the workflow)`}
        </p>
      )}
      {agentRun && (
        <details>
          <summary>
            What the agent did: {agentRun.actions.length} actions, {agentRun.agent} {agentRun.agentVersion}
          </summary>
          <ol className={styles.actions}>
            {agentRun.actions.map((action) => (
              <li key={`${action.at}-${action.action}`}>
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
