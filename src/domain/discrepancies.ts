import { flatten, type RunTree } from "./runTree";

/**
 * Business signals, as opposed to technical failures: amounts that did not match between the supplier's invoice
 * and the client's ledger. A run can succeed on every step and still post a discrepancy, so these are surfaced
 * on their own. They are read from the `discrepancies` list that matching steps put in their output.
 */
export interface Discrepancy {
  runId: string;
  stepId: string;
  vendorId: string | null;
  invoiceNumber: string;
  line: number | null;
  description: string;
  portalAmount: number;
  ledgerAmount: number;
  difference: number;
  differencePct: number | null;
  invoiceDifferencePct: number | null;
  withinTolerance: boolean;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const num = (v: unknown) => (typeof v === "number" ? v : null);
const str = (v: unknown) => (typeof v === "string" ? v : null);

export function findDiscrepancies(tree: RunTree): Discrepancy[] {
  return flatten(tree).flatMap((run) =>
    run.steps.flatMap((step) => {
      const out = step.output;
      if (!isRecord(out) || !Array.isArray(out.discrepancies)) return [];
      return out.discrepancies.filter(isRecord).map((d): Discrepancy => ({
        runId: run.runId,
        stepId: step.stepId,
        vendorId: str(out.vendorId),
        invoiceNumber: str(d.invoiceNumber) ?? "unknown invoice",
        line: num(d.line),
        description: str(d.description) ?? "",
        portalAmount: num(d.portalAmount) ?? 0,
        ledgerAmount: num(d.ledgerAmount) ?? 0,
        difference: num(d.difference) ?? 0,
        differencePct: num(d.differencePct),
        invoiceDifferencePct: num(d.invoiceDifferencePct),
        withinTolerance: d.withinTolerance === true,
      }));
    }),
  );
}

/** Whether anyone was asked before the run acted: a decision with no human review step was automatic. */
export const hasHumanReview = (tree: RunTree) =>
  flatten(tree).some((run) => run.steps.some((s) => s.type === "human_review"));
