import type { StepStatus } from "../domain/runView";
import type { RunStatus } from "../types/events";
import styles from "./StatusBadge.module.css";

type Status = StepStatus | RunStatus;

const LABELS: Record<Status, string> = {
  running: "Running",
  retrying: "Retrying",
  waiting: "Waiting for a person",
  completed: "Completed",
  failed: "Failed",
};

/** Status as text first; the color only repeats it. */
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{LABELS[status]}</span>;
}
