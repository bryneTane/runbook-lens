import { Link } from "react-router";
import { findDiscrepancies, type Discrepancy } from "../../domain/discrepancies";
import { caseFailuresInRun, type CaseFailure } from "../../domain/evals";
import { formatTime, formatUsd } from "../../domain/format";
import { attention, flatten, totalCost, type RunTree } from "../../domain/runTree";
import { DataView } from "../../ui/DataView";
import { Section } from "../../ui/Section";
import type { Cost } from "../../types/events";
import { useRunEvals } from "../evals/useRunEvals";
import { stepKey, useRunSearchParams } from "./useRunSearchParams";
import styles from "./RunOverview.module.css";

const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** What the run decided and why, shown in the side panel until a step is selected. */
export function RunOverview({ tree }: { tree: RunTree }) {
  const run = tree.view;
  const discrepancies = findDiscrepancies(tree);
  const decisions = flatten(tree).flatMap((r) => r.steps.filter((s) => s.human?.decision));

  return (
    <div className={styles.overview}>
      <EvalSection tree={tree} />

      {discrepancies.length > 0 && (
        <Section title="Amounts that did not match">
          <ul className={styles.list}>
            {discrepancies.map((d) => (
              <DiscrepancyItem key={`${d.runId}-${d.invoiceNumber}-${d.line}`} discrepancy={d} />
            ))}
          </ul>
        </Section>
      )}

      {decisions.map((step) => (
        <Section key={step.stepId} title="Human decision">
          <p>
            <strong>{step.human?.decision}</strong> by {step.human?.decidedBy}
            {step.endedAt && <> at {formatTime(step.endedAt)}</>}
          </p>
          {step.human?.note && <blockquote className={styles.note}>{step.human.note}</blockquote>}
        </Section>
      ))}

      <Section title="Outcome">
        {run.error ? (
          <p className={styles.failed}>
            {run.error.type}: {run.error.message}
          </p>
        ) : run.status === "running" ? (
          <p className={styles.muted}>Not finished yet.</p>
        ) : (
          <DataView value={run.output} />
        )}
      </Section>

      <CostSection tree={tree} />

      <Section title={`What changed in ${run.version}`}>
        <p className={run.changelog ? undefined : styles.muted}>{run.changelog ?? "No changelog recorded."}</p>
        <details>
          <summary>Run input</summary>
          <DataView value={run.input} />
        </details>
      </Section>
    </div>
  );
}

function DiscrepancyItem({ discrepancy: d }: { discrepancy: Discrepancy }) {
  return (
    <li className={styles.discrepancy}>
      <p>
        <strong>{d.vendorId}</strong> · <code>{d.invoiceNumber}</code> line {d.line}, {d.description}
      </p>
      <p className={styles.amounts}>
        Supplier {amount.format(d.portalAmount)} · ledger {amount.format(d.ledgerAmount)} · difference{" "}
        {amount.format(d.difference)}
      </p>
      <p className={styles.muted}>
        {d.differencePct !== null && `${d.differencePct}% of the line`}
        {d.differencePct !== null && d.invoiceDifferencePct !== null && ", "}
        {d.invoiceDifferencePct !== null && `${d.invoiceDifferencePct}% of the invoice`}
      </p>
      <p className={d.withinTolerance ? styles.retried : styles.failed}>
        {d.withinTolerance ? "Accepted as within tolerance" : "Outside tolerance, sent for review"}
      </p>
    </li>
  );
}

const costCategories: Record<keyof Cost["breakdown"], string> = {
  inference: "Model inference",
  environment: "Environment",
  proxy: "Proxy",
  thirdPartyApi: "Third-party APIs",
};

function CostSection({ tree }: { tree: RunTree }) {
  const failedAttemptsUsd = attention(tree).failedAttemptsUsd;
  const { breakdown } = totalCost(tree);
  return (
    <Section title="Cost">
      <dl className={styles.costs}>
        <dt>Total</dt>
        <dd className="num">{formatUsd(totalCost(tree).usd)}</dd>
        <dt>This run alone</dt>
        <dd className="num">{formatUsd(tree.view.ownCost.usd)}</dd>
        {tree.children.map((child) => (
          <div key={child.view.runId} className={styles.costRow}>
            <dt>
              <Link to={`/runs/${child.view.runId}`}>{child.view.runId}</Link>
            </dt>
            <dd className="num">{formatUsd(totalCost(child).usd)}</dd>
          </div>
        ))}
        {failedAttemptsUsd > 0 && (
          <>
            <dt>Spent on failed attempts</dt>
            <dd className="num">{formatUsd(failedAttemptsUsd)}</dd>
          </>
        )}
      </dl>
      <h4 className={styles.subheading}>By category</h4>
      <dl className={styles.costs}>
        {Object.entries(costCategories).map(([key, label]) => (
          <div key={key} className={styles.costRow}>
            <dt>{label}</dt>
            <dd className="num">{formatUsd(breakdown[key as keyof Cost["breakdown"]])}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function EvalSection({ tree }: { tree: RunTree }) {
  const evals = useRunEvals(tree.view.runId);
  if (!evals) {
    return (
      <Section title="Evals">
        <p className={styles.muted}>
          No eval results for {tree.view.workflow} {tree.view.version}.
        </p>
      </Section>
    );
  }

  const { experiment, dataset, workflow, version } = evals;
  const cases = experiment.results.length;
  const failures = caseFailuresInRun(tree, experiment, dataset);
  const handled = failures.filter((f) => f.foundIn.length > 0);
  const elsewhere = failures.filter((f) => f.foundIn.length === 0);

  return (
    <Section title="Evals">
      {experiment.passed ? (
        <p className={styles.ok}>
          {workflow} {version} passed its evals on {cases} test cases.
        </p>
      ) : (
        <p className={styles.failed}>
          {workflow} {version} failed its evals: {failures.length} of {cases} test cases wrong.
        </p>
      )}
      {handled.length > 0 && (
        <>
          <p>This run handled {handled.length === 1 ? "one of them" : `${handled.length} of them`}:</p>
          <ul className={styles.list}>
            {handled.map((failure) => (
              <CaseFailureItem key={failure.caseId} failure={failure} />
            ))}
          </ul>
        </>
      )}
      {elsewhere.length > 0 && (
        <p className={styles.muted}>Not in this run: {elsewhere.map((f) => f.caseId).join(", ")}.</p>
      )}
      <p>
        <Link to="/evals">Compare versions</Link>
      </p>
    </Section>
  );
}

const shown = (value: unknown) => (typeof value === "string" ? value : JSON.stringify(value));

function CaseFailureItem({ failure }: { failure: CaseFailure }) {
  const { select } = useRunSearchParams();
  return (
    <li className={styles.discrepancy}>
      <p>
        <code>{failure.caseId}</code> · failed {failure.failedChecks.join(", ")}
      </p>
      {failure.differences.map((d) => (
        <p key={d.field} className={styles.amounts}>
          {d.field}: expected {shown(d.expected)}, got {shown(d.actual)}
        </p>
      ))}
      {failure.foundIn.map(({ run, steps }) => (
        <p key={run.runId} className={styles.muted}>
          In {run.workflow} {run.version}:{" "}
          {steps.map((step, i) => (
            <span key={step.stepId}>
              {i > 0 && ", "}
              <button type="button" className={styles.stepLink} onClick={() => select(stepKey(run.runId, step.stepId))}>
                {step.name}
              </button>
            </span>
          ))}
        </p>
      ))}
    </li>
  );
}
