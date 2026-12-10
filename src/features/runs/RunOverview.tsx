import { Link } from "react-router";
import { findDiscrepancies, hasHumanReview, type Discrepancy } from "../../domain/discrepancies";
import { formatTime, formatUsd } from "../../domain/format";
import { attention, flatten, totalCost, type RunTree } from "../../domain/runTree";
import { DataView } from "../../ui/DataView";
import { Section } from "../../ui/Section";
import { useEvalExperiment } from "../evals/useEvalExperiment";
import styles from "./RunOverview.module.css";

const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** What the run decided and why, shown in the side panel until a step is selected. */
export function RunOverview({ tree }: { tree: RunTree }) {
  const run = tree.view;
  const discrepancies = findDiscrepancies(tree);
  const decisions = flatten(tree).flatMap((r) => r.steps.filter((s) => s.human?.decision));

  return (
    <div className={styles.overview}>
      <h2 id="panel-title" className={styles.title}>
        Run overview
      </h2>

      {discrepancies.length > 0 && (
        <Section title="Amounts that did not match">
          <ul className={styles.list}>
            {discrepancies.map((d) => (
              <DiscrepancyItem key={`${d.runId}-${d.invoiceNumber}-${d.line}`} discrepancy={d} />
            ))}
          </ul>
          {discrepancies.some((d) => d.withinTolerance) && !hasHumanReview(tree) && (
            <p className={styles.failed}>Posted without asking anyone.</p>
          )}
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
      <EvalSection workflow={run.workflow} version={run.version} />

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

function CostSection({ tree }: { tree: RunTree }) {
  const failedAttemptsUsd = attention(tree).failedAttemptsUsd;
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
    </Section>
  );
}

function EvalSection({ workflow, version }: { workflow: string; version: string }) {
  const experiment = useEvalExperiment(workflow, version);
  return (
    <Section title="Evals">
      <p className={experiment ? (experiment.passed ? styles.ok : styles.failed) : styles.muted}>
        {experiment
          ? `${version} ${experiment.passed ? "passed" : "failed"} on ${experiment.results.length} test invoices.`
          : `No eval results for ${version}.`}{" "}
        {experiment && <Link to="/evals">Compare versions</Link>}
      </p>
    </Section>
  );
}
