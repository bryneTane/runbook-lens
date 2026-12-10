import { describe, expect, it } from "vitest";
import type { RunFile } from "../types/events";
import v7 from "../../public/data/runs/run_495db021ac8d.json";
import v7Harbourline from "../../public/data/runs/run_6c271048e40c.json";
import nightly from "../../public/data/runs/run_029b36f1dcbb.json";
import { buildRunView, isTroubled } from "./runView";

const view = (raw: unknown) => buildRunView(raw as RunFile);

describe("buildRunView", () => {
  it("groups the scenario run into its steps, including child runs and the human review", () => {
    const run = view(v7);
    expect(run.status).toBe("completed");
    expect(run.steps.map((s) => s.type)).toEqual(["task", "child_run", "child_run", "task", "human_review", "task"]);
    const review = run.steps.find((s) => s.type === "human_review");
    expect(review?.human).toMatchObject({ decision: "post_matched_only", decidedBy: "m.okafor@brightwater.example" });
  });

  it("keeps each attempt of a retried step, with its error and cost", () => {
    const post = view(v7).steps.at(-1);
    expect(post?.status).toBe("completed");
    expect(post?.attempts.map((a) => a.outcome)).toEqual(["retried", "succeeded"]);
    expect(post?.attempts[0]?.error?.type).toBe("LedgerUnavailable");
  });

  it("counts what failed attempts cost", () => {
    const agent = view(v7Harbourline).steps[0];
    expect(agent?.attempts).toHaveLength(2);
    expect(agent?.failedAttemptsCostUsd).toBeCloseTo(0.0896, 4);
  });

  it("sums the run's own cost from every attempt, without its children", () => {
    expect(view(v7).ownCost.usd).toBeCloseTo(0.0144, 4);
  });

  it("finds the few failed steps among hundreds of interleaved ones in a run marked completed", () => {
    const run = view(nightly);
    expect(run.status).toBe("completed");
    expect(run.steps).toHaveLength(301);
    const failed = run.steps.filter((s) => s.status === "failed");
    expect(failed.map((s) => s.error?.type).sort()).toEqual([
      "AccountMappingMissing",
      "AccountMappingMissing",
      "PeriodLocked",
      "PeriodLocked",
      "PeriodLocked",
      "PeriodLocked",
    ]);
    expect(run.steps.filter(isTroubled).length).toBeGreaterThan(failed.length);
  });
});
