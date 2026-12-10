import type { EvalDataset, EvalExperiment } from "../types/evals";

/** The eval experiment run for this exact workflow version, if there was one. */
export const experimentFor = (experiments: EvalExperiment[], workflow: string, version: string) =>
  experiments.find((e) => e.workflow === workflow && e.workflowVersion === version);

export const failedMetrics = (experiment: EvalExperiment) => experiment.metrics.filter((m) => !m.passed);

/** Cases the version got wrong: should have been flagged for review and was not, or the reverse. */
export const missedCases = (experiment: EvalExperiment) =>
  experiment.results.filter((r) => !r.checks.discrepancyDetection.passed || !r.checks.invoiceExtraction.passed);

export interface CaseComparison {
  caseId: string;
  vendorId: string;
  shouldBeFlagged: boolean;
  /** Per experiment, in the order given: what the version decided, and whether that was right. */
  results: { flagged: boolean; correct: boolean }[];
}

export function compareCases(dataset: EvalDataset, experiments: EvalExperiment[]): CaseComparison[] {
  return dataset.cases.map((c) => ({
    caseId: c.caseId,
    vendorId: c.input.ledgerInvoice.vendorId,
    shouldBeFlagged: c.expected.needsReview,
    results: experiments.map((e) => {
      const r = e.results.find((x) => x.caseId === c.caseId);
      return {
        flagged: r?.actual.needsReview ?? false,
        correct: r !== undefined && r.checks.discrepancyDetection.passed && r.checks.invoiceExtraction.passed,
      };
    }),
  }));
}
