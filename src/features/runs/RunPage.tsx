import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { runTreeQuery } from "../../api/queries";
import { QueryState } from "../../ui/QueryState";
import { EvalBanner } from "../evals/EvalBanner";
import { RunBreadcrumb } from "./RunBreadcrumb";
import { RunHeader } from "./RunHeader";
import { SidePanel } from "./SidePanel";
import { StepTable } from "./StepTable";
import styles from "./RunPage.module.css";

/** One run: its key figures, the steps right below, and beside them the run overview or the selected step. */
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
            <SidePanel tree={t} />
          </div>
        </div>
      )}
    </QueryState>
  );
}
