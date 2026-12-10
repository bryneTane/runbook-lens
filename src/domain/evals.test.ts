import { expect, it } from "vitest";
import type { EvalDataset, EvalExperimentsFile } from "../types/evals";
import datasetJson from "../../public/data/evals/dataset.json";
import experimentsJson from "../../public/data/evals/experiments.json";
import { compareCases, experimentFor, failedMetrics, missedCases } from "./evals";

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
