import type { CaseResult, EvalDataset, EvalExperiment } from "../types/evals";
import type { RunView, Step } from "./runView";
import { flatten, type RunTree } from "./runTree";

/** The eval experiment run for this exact workflow version, if there was one. */
export const experimentFor = (experiments: EvalExperiment[], workflow: string, version: string) =>
  experiments.find((e) => e.workflow === workflow && e.workflowVersion === version);

export const failedMetrics = (experiment: EvalExperiment) => experiment.metrics.filter((m) => !m.passed);

/** The names of the checks a case failed, whatever checks the workflow's evals define. */
export function failedChecks(result: CaseResult): string[] {
  const checks: Record<string, { passed: boolean }> = result.checks;
  return Object.entries(checks)
    .filter(([, check]) => !check.passed)
    .map(([name]) => name);
}

/** Cases the version got wrong: at least one of their checks failed. */
export const missedCases = (experiment: EvalExperiment) => experiment.results.filter((r) => failedChecks(r).length > 0);

export interface Difference {
  field: string;
  expected: unknown;
  actual: unknown;
}

/** Fields the case expected that the version produced with another value. */
export function differences(expected: object, actual: object): Difference[] {
  const produced: Record<string, unknown> = { ...actual };
  return Object.entries(expected)
    .filter(([field, value]) => field in produced && JSON.stringify(value) !== JSON.stringify(produced[field]))
    .map(([field, value]) => ({ field, expected: value, actual: produced[field] }));
}

/** Whether a value holds the given string as one of its values, at any depth. Parts of longer strings do not count. */
function holds(value: unknown, id: string): boolean {
  if (value === id) return true;
  if (Array.isArray(value)) return value.some((v) => holds(v, id));
  if (typeof value === "object" && value !== null) return Object.values(value).some((v) => holds(v, id));
  return false;
}

export interface CaseFailure {
  caseId: string;
  failedChecks: string[];
  differences: Difference[];
  /** Per run of this tree, the steps whose output holds the case id. Runs without such a step are left out. */
  foundIn: { run: RunView; steps: Step[] }[];
}

/**
 * The cases a version gets wrong in its evals, and where each one went through this run. A case is recognised by
 * its id among the step outputs, so this needs no knowledge of the workflow's fields; it relies on case ids being
 * business keys (an invoice number here) rather than labels that only the eval dataset uses.
 */
export function caseFailuresInRun(tree: RunTree, experiment: EvalExperiment, dataset: EvalDataset): CaseFailure[] {
  const runs = flatten(tree);
  return missedCases(experiment).map((result) => {
    const expected = dataset.cases.find((c) => c.caseId === result.caseId)?.expected;
    return {
      caseId: result.caseId,
      failedChecks: failedChecks(result),
      differences: expected ? differences(expected, result.actual) : [],
      foundIn: runs
        .map((run) => ({ run, steps: run.steps.filter((step) => holds(step.output, result.caseId)) }))
        .filter(({ steps }) => steps.length > 0),
    };
  });
}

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
        correct: r !== undefined && failedChecks(r).length === 0,
      };
    }),
  }));
}
