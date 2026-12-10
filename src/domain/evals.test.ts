import { expect, it } from "vitest";
import type { EvalDataset, EvalExperimentsFile } from "../types/evals";
import datasetJson from "../../public/data/evals/dataset.json";
import experimentsJson from "../../public/data/evals/experiments.json";
import { caseFailuresInRun, compareCases, experimentFor, failedMetrics, missedCases } from "./evals";
import { recorded, treeOf } from "./testRuns";

const dataset = datasetJson as EvalDataset;
const { experiments } = experimentsJson as EvalExperimentsFile;

it("finds that v8 failed its evals on discrepancy recall while v7 passed", () => {
  const v8 = experimentFor(experiments, "invoice_reconciliation", "v8")!;
  expect(v8.passed).toBe(false);
  expect(failedMetrics(v8).map((m) => m.name)).toEqual(["discrepancy_recall"]);
  expect(missedCases(v8).map((r) => r.caseId)).toEqual(["INV-HH-2609-031", "INV-HH-2610-004"]);
  expect(experimentFor(experiments, "invoice_reconciliation", "v7")?.passed).toBe(true);
  expect(experimentFor(experiments, "nightly_ledger_sync", "v3")).toBeUndefined();
});

it("lines up each case's expected flag with what each version decided", () => {
  const rows = compareCases(dataset, experiments);
  const hh = rows.find((r) => r.caseId === "INV-HH-2610-004")!;
  expect(hh).toEqual({
    caseId: "INV-HH-2610-004",
    vendorId: "v0977",
    shouldBeFlagged: true,
    results: [
      { flagged: true, correct: true },
      { flagged: false, correct: false },
    ],
  });
});

it("traces each case v8 gets wrong to the steps of a run that handled it, without knowing the workflow's fields", () => {
  const v8 = experimentFor(experiments, "invoice_reconciliation", "v8")!;
  const tree = treeOf(recorded.v8, recorded.v8Calder, recorded.v8Harbourline);
  const [september, october] = caseFailuresInRun(tree, v8, dataset);

  expect(october).toMatchObject({
    caseId: "INV-HH-2610-004",
    failedChecks: ["discrepancyDetection"],
    differences: [{ field: "needsReview", expected: true, actual: false }],
  });
  expect(october?.foundIn.flatMap(({ run, steps }) => steps.map((step) => `${run.workflow}:${step.name}`))).toEqual([
    "invoice_reconciliation:fetch_open_invoices",
    "invoice_reconciliation:reconcile_vendor",
    "invoice_reconciliation:post_ledger_entries",
    "reconcile_vendor:run_agent",
    "reconcile_vendor:match_invoice_lines",
  ]);
  expect(september).toMatchObject({ caseId: "INV-HH-2609-031", foundIn: [] });
});
