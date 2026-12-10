import type { Cost } from "../types/events";
import { addCost, isTroubled, type RunView } from "./runView";

/** A run with the child runs its steps started, loaded from their own files. */
export interface RunTree {
  view: RunView;
  children: RunTree[];
}

/** What the run cost, its child runs included. A parent's own events only carry its own cost. */
export function totalCost(tree: RunTree): Cost {
  return tree.children.reduce((sum, child) => addCost(sum, totalCost(child)), tree.view.ownCost);
}

/** Every run in the tree, the root first. */
export function flatten(tree: RunTree): RunView[] {
  return [tree.view, ...tree.children.flatMap(flatten)];
}

export interface Attention {
  failedSteps: number;
  retriedSteps: number;
  /** Spent on attempts that did not succeed, across the tree. */
  failedAttemptsUsd: number;
}

/** What a "completed" status can hide, counted across the run and its children. */
export function attention(tree: RunTree): Attention {
  const steps = flatten(tree).flatMap((run) => run.steps);
  return {
    failedSteps: steps.filter((s) => s.status === "failed").length,
    retriedSteps: steps.filter((s) => isTroubled(s) && s.status !== "failed").length,
    failedAttemptsUsd: steps.reduce((sum, s) => sum + s.failedAttemptsCostUsd, 0),
  };
}
