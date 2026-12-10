import { describe, expect, it } from "vitest";
import { attention, totalCost } from "./runTree";
import { recorded, treeOf } from "./testRuns";

const { v7, v7Calder, v7Harbourline, v8, v8Calder, v8Harbourline, nightly } = recorded;

describe("run tree", () => {
  it("adds the child runs to the cost of the scenario run", () => {
    const tree = treeOf(v7, v7Calder, v7Harbourline);
    expect(tree.view.ownCost.usd).toBeCloseTo(0.0144, 4);
    expect(totalCost(tree).usd).toBeCloseTo(0.8019, 4);
    const b = totalCost(tree).breakdown;
    expect(b.inference + b.environment + b.proxy + b.thirdPartyApi).toBeCloseTo(0.8019, 4);
  });

  it("counts the retries and what failed attempts cost across children", () => {
    const a = attention(treeOf(v7, v7Calder, v7Harbourline));
    expect(a).toMatchObject({ failedSteps: 0, retriedSteps: 2 });
    expect(a.failedAttemptsUsd).toBeGreaterThan(0.0896);
  });

  it("shows a clean v8 run as clean: its problem is only visible through evals", () => {
    expect(attention(treeOf(v8, v8Calder, v8Harbourline))).toMatchObject({ failedSteps: 0, retriedSteps: 0 });
  });

  it("surfaces the failed batches of the nightly run", () => {
    expect(attention(treeOf(nightly)).failedSteps).toBe(6);
  });
});
