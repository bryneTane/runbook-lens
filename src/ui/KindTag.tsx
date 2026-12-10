import type { StepType } from "../types/events";
import styles from "./KindTag.module.css";

const LABELS: Record<StepType, string> = {
  agent: "Agent",
  task: "Task",
  child_run: "Child run",
  human_review: "Human review",
};

export function KindTag({ type }: { type: StepType }) {
  return <span className={`${styles.tag} ${styles[type]}`}>{LABELS[type]}</span>;
}
