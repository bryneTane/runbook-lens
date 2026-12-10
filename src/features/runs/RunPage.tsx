import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { runTreeQuery } from "../../api/queries";
import { findRun, type RunTree } from "../../domain/runTree";
import { QueryState } from "../../ui/QueryState";
import { EvalBanner } from "../evals/EvalBanner";
import { RunBreadcrumb } from "./RunBreadcrumb";
import { RunHeader } from "./RunHeader";
import { RunOverview } from "./RunOverview";
import { StepDetail } from "./StepDetail";
import { StepTable } from "./StepTable";
import { parseStepKey, useRunSearchParams } from "./useRunSearchParams";
import styles from "./RunPage.module.css";

/** One run: a one-line header, the steps right below, and beside them the selected step or the run overview. */
export function RunPage() {
  const { runId = "" } = useParams();
  const tree = useQuery(runTreeQuery(useQueryClient(), runId));

  return (
    <QueryState query={tree}>
      {(t) => (
        <div className={styles.page}>
          <RunBreadcrumb runId={t.view.runId} />
          <RunHeader tree={t} />
          <EvalBanner workflow={t.view.workflow} version={t.view.version} />
          <div className={styles.split}>
            <StepTable tree={t} />
            <aside aria-labelledby="panel-title" className={styles.panel}>
              <SidePanel tree={t} />
            </aside>
          </div>
        </div>
      )}
    </QueryState>
  );
}

function SidePanel({ tree }: { tree: RunTree }) {
  const { selected } = useRunSearchParams();
  const key = parseStepKey(selected);
  const owner = key ? findRun(tree, key.runId) : undefined;
  const step = owner?.view.steps.find((s) => s.stepId === key?.stepId);
  return owner && step ? <StepDetail tree={owner} step={step} /> : <RunOverview tree={tree} />;
}
