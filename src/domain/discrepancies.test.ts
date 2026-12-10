import { expect, it } from "vitest";
import { findDiscrepancies, hasHumanReview } from "./discrepancies";
import { recorded, treeOf } from "./testRuns";

const { v7, v7Calder, v7Harbourline, v8, v8Calder, v8Harbourline } = recorded;

it("finds why v0977 was flagged in v7: one line outside the per-line tolerance, sent to a person", () => {
  const tree = treeOf(v7, v7Calder, v7Harbourline);
  expect(findDiscrepancies(tree)).toEqual([
    expect.objectContaining({
      vendorId: "v0977",
      invoiceNumber: "INV-HH-2609-031",
      line: 4,
      description: "Freight surcharge, September",
      portalAmount: 1180,
      ledgerAmount: 1000,
      differencePct: 18,
      withinTolerance: false,
    }),
  ]);
  expect(hasHumanReview(tree)).toBe(true);
});

it("finds the discrepancy v8 let through as within tolerance, with nobody asked", () => {
  const tree = treeOf(v8, v8Calder, v8Harbourline);
  const [d] = findDiscrepancies(tree);
  expect(d).toMatchObject({ vendorId: "v0977", difference: 240, differencePct: 19.67, withinTolerance: true });
  expect(hasHumanReview(tree)).toBe(false);
});
