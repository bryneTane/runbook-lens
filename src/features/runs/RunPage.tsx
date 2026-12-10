import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { runTreeQuery } from "../../api/queries";
import { findRun } from "../../domain/runTree";
import { QueryState } from "../../ui/QueryState";
import { RunSummary } from "./RunSummary";
import { StepDetail } from "./StepDetail";
import { StepTable } from "./StepTable";
import { useRunSearchParams } from "./useRunSearchParams";
import styles from "./RunPage.module.css";

/** One run: the answer first (summary), then what happened step by step, then why a step ended as it did. */
export function RunPage() {
  const { runId = "" } = useParams();
  const tree = useQuery(runTreeQuery(useQueryClient(), runId));
  const { selected } = useRunSearchParams();

  return (
    <QueryState query={tree}>
      {(t) => {
        const [selRunId, selStepId] = selected?.split(":") ?? [];
        const selRun = selRunId ? findRun(t, selRunId) : undefined;
        const step = selRun?.view.steps.find((s) => s.stepId === selStepId);
        return (
          <div className={styles.page}>
            <RunSummary tree={t} />
            <div className={step ? styles.split : undefined}>
              <StepTable tree={t} />
              {step && selRun && <StepDetail run={selRun.view} step={step} tree={selRun} />}
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}
