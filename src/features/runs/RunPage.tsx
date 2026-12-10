import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { runTreeQuery } from "../../api/queries";
import { findDiscrepancies } from "../../domain/discrepancies";
import type { RunTree } from "../../domain/runTree";
import { InvoiceHighlights } from "../../ui/InvoiceView";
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
        <InvoiceHighlights value={discrepantLines(t)}>
          <div className={styles.page}>
            <RunBreadcrumb runId={t.view.runId} />
            <RunHeader tree={t} />
            <EvalBanner workflow={t.view.workflow} version={t.view.version} />
            <div className={styles.split}>
              <StepTable tree={t} />
              <SidePanel tree={t} />
            </div>
          </div>
        </InvoiceHighlights>
      )}
    </QueryState>
  );
}

function discrepantLines(tree: RunTree): Map<string, Set<number>> {
  const lines = new Map<string, Set<number>>();
  for (const d of findDiscrepancies(tree)) {
    if (d.line === null) continue;
    lines.set(d.invoiceNumber, (lines.get(d.invoiceNumber) ?? new Set()).add(d.line));
  }
  return lines;
}
