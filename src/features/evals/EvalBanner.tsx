import { TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import { failedMetrics, missedCases } from "../../domain/evals";
import { useRunEvals } from "./useRunEvals";
import styles from "./EvalBanner.module.css";

/** A run can succeed on every step and still be wrong: say so when the evaluated workflow version failed its evals. */
export function EvalBanner({ runId }: { runId: string }) {
  const evals = useRunEvals(runId);
  if (!evals || evals.experiment.passed) return null;
  const { experiment, workflow, version } = evals;
  const metrics = failedMetrics(experiment).map((m) => `${m.name} ${m.value}, needs ${m.threshold}`);
  return (
    <p role="alert" className={styles.banner}>
      <TriangleAlert size={16} aria-hidden className={styles.icon} />
      <strong>
        {workflow} {version} failed its evals.
      </strong>{" "}
      It got {missedCases(experiment).length} of {experiment.results.length} test cases wrong ({metrics.join("; ")}).
      Every step of this run can succeed and its result still be wrong. <Link to="/evals">Compare versions</Link>
    </p>
  );
}
