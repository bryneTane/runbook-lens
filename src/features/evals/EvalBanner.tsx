import { Link } from "react-router";
import { failedMetrics, missedCases } from "../../domain/evals";
import { useEvalExperiment } from "./useEvalExperiment";
import styles from "./EvalBanner.module.css";

/** A run can succeed on every step and still be wrong: say so when its workflow version failed its evals. */
export function EvalBanner({ workflow, version }: { workflow: string; version: string }) {
  const experiment = useEvalExperiment(workflow, version);
  if (!experiment || experiment.passed) return null;
  const metrics = failedMetrics(experiment).map((m) => `${m.name} ${m.value}, needs ${m.threshold}`);
  return (
    <p role="alert" className={styles.banner}>
      <strong>
        {workflow} {version} failed its evals.
      </strong>{" "}
      It got {missedCases(experiment).length} of {experiment.results.length} test invoices wrong ({metrics.join("; ")}
      ). Every step of this run can succeed and its result still be wrong. <Link to="/evals">Compare versions</Link>
    </p>
  );
}
