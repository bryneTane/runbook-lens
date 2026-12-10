import { useEffect, useId } from "react";
import { findRun, type RunTree } from "../../domain/runTree";
import { RunOverview } from "./RunOverview";
import { StepDetail } from "./StepDetail";
import { parseStepKey, useRunSearchParams } from "./useRunSearchParams";
import styles from "./SidePanel.module.css";

/**
 * Beside the steps: the run overview, or the selected step. Both stay one click away as tabs, and Escape goes back
 * to the overview.
 */
export function SidePanel({ tree }: { tree: RunTree }) {
  const { selected, select } = useRunSearchParams();
  const key = parseStepKey(selected);
  const owner = key ? findRun(tree, key.runId) : undefined;
  const step = owner?.view.steps.find((s) => s.stepId === key?.stepId);
  const overviewTab = useId();
  const stepTab = useId();
  const panel = useId();

  useEffect(() => {
    if (!step) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") select(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [step, select]);

  return (
    <aside aria-label="Details" className={styles.panel}>
      <div role="tablist" aria-label="Details" className={styles.tabs}>
        <button
          id={overviewTab}
          type="button"
          role="tab"
          aria-selected={!step}
          aria-controls={panel}
          className={styles.tab}
          onClick={() => select(null)}
        >
          Overview
        </button>
        {step && (
          <button id={stepTab} type="button" role="tab" aria-selected aria-controls={panel} className={styles.tab}>
            {step.name}
          </button>
        )}
      </div>
      <div id={panel} role="tabpanel" aria-labelledby={step ? stepTab : overviewTab}>
        {owner && step ? <StepDetail tree={owner} step={step} /> : <RunOverview tree={tree} />}
      </div>
    </aside>
  );
}
