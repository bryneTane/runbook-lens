import type { Cost } from "../types/events";
import { addCost, isTroubled, type RunView, type Step } from "./runView";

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

/** The subtree of the child run a step started, if it was loaded. */
export const childTree = (tree: RunTree, childRunId: string | null) =>
  childRunId === null ? undefined : tree.children.find((c) => c.view.runId === childRunId);

export function findRun(tree: RunTree, runId: string): RunTree | undefined {
  if (tree.view.runId === runId) return tree;
  for (const child of tree.children) {
    const found = findRun(child, runId);
    if (found) return found;
  }
  return undefined;
}

/** Whether a step, or anything under it when it started a child run, needs attention. */
export function needsAttention(tree: RunTree, step: Step): boolean {
  if (isTroubled(step)) return true;
  const child = childTree(tree, step.childRunId);
  return child !== undefined && child.view.steps.some((s) => needsAttention(child, s));
}

/**
 * What a step cost: a child run step costs its whole child run, a step with attempts costs their sum, and a step
 * that reported no cost (a human review) has none rather than zero.
 */
export function stepCostUsd(tree: RunTree, step: Step): number | null {
  const child = childTree(tree, step.childRunId);
  if (child) return totalCost(child).usd;
  return step.attempts.length > 0 ? step.costUsd : null;
}
