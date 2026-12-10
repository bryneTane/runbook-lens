import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { evalsQuery } from "../../api/queries";
import { experimentFor, failedMetrics, missedCases } from "../../domain/evals";
import styles from "./EvalBanner.module.css";

/** A run can be all green and still wrong: say when its workflow version failed its evals. */
export function EvalBanner({ workflow, version }: { workflow: string; version: string }) {
  const evals = useQuery(evalsQuery);
  if (!evals.data) return null;
  const experiment = experimentFor(evals.data.experiments, workflow, version);
  if (!experiment)
    return (
      <p className={styles.none}>
        No eval results for {workflow} {version}.
      </p>
    );
  if (experiment.passed)
    return (
      <p className={styles.passed}>
        {version} passed its evals ({experiment.results.length} cases). <Link to="/evals">See evals</Link>
      </p>
    );
  const missed = missedCases(experiment);
  return (
    <div role="alert" className={styles.failed}>
      <strong>
        {workflow} {version} failed its evals.
      </strong>{" "}
      {failedMetrics(experiment)
        .map((m) => `${m.name} is ${m.value}, needs ${m.threshold}`)
        .join("; ")}
      . It got {missed.length} of {experiment.results.length} test invoices wrong (
      {missed.map((r) => r.caseId).join(", ")}
      ), so the results of this run may be wrong even though every step succeeded.{" "}
      <Link to="/evals">Compare versions</Link>
    </div>
  );
}
