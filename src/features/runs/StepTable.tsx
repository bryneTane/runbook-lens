import { ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, useState } from "react";
import { durationMs, formatDuration, formatUsd } from "../../domain/format";
import { attention, childTree, needsAttention, stepCostUsd, type RunTree } from "../../domain/runTree";
import type { Step } from "../../domain/runView";
import { KindTag } from "../../ui/KindTag";
import { StatusBadge } from "../../ui/StatusBadge";
import { stepKey, useRunSearchParams } from "./useRunSearchParams";
import styles from "./StepTable.module.css";

/** What happened, in order, one row per step; child runs open in place. */
export function StepTable({ tree }: { tree: RunTree }) {
  const { filter, setFilter } = useRunSearchParams();
  const a = attention(tree);
  const troubled = a.failedSteps + a.retriedSteps;

  return (
    <section aria-labelledby="steps-title" className={styles.section}>
      <div className={styles.toolbar}>
        <h2 id="steps-title" className={styles.title}>
          Steps
        </h2>
        <div role="group" aria-label="Filter steps" className={styles.filters}>
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
            All
          </button>
          <button type="button" aria-pressed={filter === "attention"} onClick={() => setFilter("attention")}>
            Failed or retried ({troubled})
          </button>
        </div>
      </div>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Status</th>
              <th scope="col" className="num">
                Attempts
              </th>
              <th scope="col" className="num">
                Duration
              </th>
              <th scope="col" className="num">
                Cost
              </th>
            </tr>
          </thead>
          <tbody>
            <StepRows tree={tree} depth={0} onlyAttention={filter === "attention"} />
          </tbody>
        </table>
      </div>
      {filter === "attention" && troubled === 0 && <p className={styles.empty}>No failed or retried steps.</p>}
    </section>
  );
}

function StepRows({ tree, depth, onlyAttention }: { tree: RunTree; depth: number; onlyAttention: boolean }) {
  // When filtering, failed steps come first: they are what is left to fix; retried ones recovered on their own.
  const steps = onlyAttention
    ? tree.view.steps
        .filter((s) => needsAttention(tree, s))
        .sort((a, b) => Number(b.status === "failed") - Number(a.status === "failed"))
    : tree.view.steps;
  // Steps sharing a name (one per batch, one per vendor) are told apart by their id.
  const nameCounts = new Map<string, number>();
  for (const s of tree.view.steps) nameCounts.set(s.name, (nameCounts.get(s.name) ?? 0) + 1);
  return steps.map((step) => (
    <StepRow
      key={step.stepId}
      tree={tree}
      step={step}
      depth={depth}
      onlyAttention={onlyAttention}
      showId={(nameCounts.get(step.name) ?? 0) > 1}
    />
  ));
}

function StepRow({
  tree,
  step,
  depth,
  onlyAttention,
  showId,
}: {
  tree: RunTree;
  step: Step;
  depth: number;
  onlyAttention: boolean;
  showId: boolean;
}) {
  const { selected, select } = useRunSearchParams();
  const key = stepKey(tree.view.runId, step.stepId);
  const child = childTree(tree, step.childRunId);
  const [open, setOpen] = useState(false);
  const expanded = open || (onlyAttention && child !== undefined);
  const cost = stepCostUsd(tree, step);

  return (
    <Fragment>
      <tr className={selected === key ? styles.selected : undefined}>
        <td style={{ paddingLeft: `calc(var(--space-3) + ${depth * 24}px)` }}>
          <div className={styles.stepCell}>
            {child && (
              <button
                type="button"
                className={styles.toggle}
                aria-expanded={expanded}
                aria-label={`${expanded ? "Hide" : "Show"} the steps of child run ${child.view.runId}`}
                onClick={() => setOpen(!expanded)}
              >
                {expanded ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
              </button>
            )}
            <button type="button" className={styles.stepName} onClick={() => select(selected === key ? null : key)}>
              {step.name}
            </button>
            <KindTag type={step.type} />
            {showId && <code className={styles.stepId}>{step.stepId}</code>}
          </div>
          {step.error && (
            <div className={styles.error}>
              {step.error.type}: {step.error.message}
            </div>
          )}
        </td>
        <td>
          <StatusBadge status={step.status} />
        </td>
        <td className={`num ${step.attempts.length > 1 ? styles.retried : ""}`}>{step.attempts.length || "–"}</td>
        <td className="num">{formatDuration(durationMs(step.startedAt, step.endedAt))}</td>
        <td className="num" title={child ? "Includes the child run" : undefined}>
          {cost === null ? "–" : formatUsd(cost)}
        </td>
      </tr>
      {child && expanded && <StepRows tree={child} depth={depth + 1} onlyAttention={onlyAttention} />}
    </Fragment>
  );
}
