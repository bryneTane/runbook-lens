import type { AgentRun, Cost, RunEvent, RunFile, RunStatus, StepError, StepType } from "../types/events";
import { assertNever } from "./assertNever";

/**
 * Turns a run's event log into what an FDE reads: one row per step, its attempts grouped under it.
 * Pure and order-independent of step interleaving, so the same fold can be fed by a live stream later.
 */

export type StepStatus = "running" | "retrying" | "waiting" | "completed" | "failed";
export type AttemptOutcome = "running" | "succeeded" | "retried" | "failed";

export interface Attempt {
  number: number;
  startedAt: string;
  endedAt: string | null;
  outcome: AttemptOutcome;
  error: StepError | null;
  /** Cost is reported when an attempt ends, including attempts that failed. */
  cost: Cost | null;
  model: string | null;
  agentRunId: string | null;
}

export interface HumanReview {
  question: string;
  options: string[];
  assignedTo: string;
  timeoutSeconds: number;
  onTimeout: string;
  decision: string | null;
  decidedBy: string | null;
  note: string | null;
}

export interface Step {
  stepId: string;
  name: string;
  type: StepType;
  status: StepStatus;
  startedAt: string;
  endedAt: string | null;
  input: unknown;
  output: unknown;
  error: StepError | null;
  attempts: Attempt[];
  costUsd: number;
  /** Spent on attempts that did not succeed. */
  failedAttemptsCostUsd: number;
  childRunId: string | null;
  childStatus: RunStatus | null;
  human: HumanReview | null;
}

export interface RunView {
  runId: string;
  workflow: string;
  version: string;
  parentRunId: string | null;
  changelog: string | null;
  input: unknown;
  status: RunStatus;
  startedAt: string | null;
  endedAt: string | null;
  output: unknown;
  error: StepError | null;
  steps: Step[];
  /** This run's own cost, without its child runs (they live in their own files). */
  ownCost: Cost;
  /** The agent runs behind agent step attempts, by agentRunId. */
  agentRuns: Record<string, AgentRun>;
}

export const zeroCost = (): Cost => ({
  usd: 0,
  breakdown: { inference: 0, environment: 0, proxy: 0, thirdPartyApi: 0 },
});

export function addCost(a: Cost, b: Cost): Cost {
  return {
    usd: a.usd + b.usd,
    breakdown: {
      inference: a.breakdown.inference + b.breakdown.inference,
      environment: a.breakdown.environment + b.breakdown.environment,
      proxy: a.breakdown.proxy + b.breakdown.proxy,
      thirdPartyApi: a.breakdown.thirdPartyApi + b.breakdown.thirdPartyApi,
    },
  };
}

export function buildRunView(run: RunFile): RunView {
  const view: RunView = {
    runId: run.runId,
    workflow: run.workflow,
    version: run.version,
    parentRunId: run.parentRunId,
    changelog: null,
    input: null,
    status: "running",
    startedAt: null,
    endedAt: null,
    output: null,
    error: null,
    steps: [],
    ownCost: zeroCost(),
    agentRuns: run.agentRuns,
  };
  const steps = new Map<string, Step>();

  const newStep = (e: { stepId: string; stepName: string; stepType: StepType; timestamp: string }, input: unknown) => {
    const step: Step = {
      stepId: e.stepId,
      name: e.stepName,
      type: e.stepType,
      status: "running",
      startedAt: e.timestamp,
      endedAt: null,
      input,
      output: null,
      error: null,
      attempts: [],
      costUsd: 0,
      failedAttemptsCostUsd: 0,
      childRunId: null,
      childStatus: null,
      human: null,
    };
    steps.set(e.stepId, step);
    view.steps.push(step);
    return step;
  };
  const stepOf = (stepId: string) => {
    const step = steps.get(stepId);
    if (!step) throw new Error(`Event for step ${stepId} arrived before the step started`);
    return step;
  };

  for (const e of run.events) {
    switch (e.type) {
      case "run_started":
        view.startedAt = e.timestamp;
        view.input = e.input;
        view.changelog = e.changelog ?? null;
        break;
      case "step_started": {
        const step = steps.get(e.stepId) ?? newStep(e, e.input);
        step.status = "running";
        step.attempts.push({
          number: e.attempt,
          startedAt: e.timestamp,
          endedAt: null,
          outcome: "running",
          error: null,
          cost: null,
          model: null,
          agentRunId: null,
        });
        break;
      }
      case "step_attempt_failed":
      case "step_completed":
      case "step_failed": {
        const step = stepOf(e.stepId);
        const attempt = step.attempts.find((a) => a.number === e.attempt);
        if (!attempt) throw new Error(`Attempt ${e.attempt} of step ${e.stepId} ended before it started`);
        attempt.endedAt = e.timestamp;
        attempt.cost = e.cost;
        attempt.model = e.model ?? null;
        attempt.agentRunId = e.agentRunId ?? null;
        step.costUsd += e.cost.usd;
        view.ownCost = addCost(view.ownCost, e.cost);
        if (e.type === "step_completed") {
          attempt.outcome = "succeeded";
          step.status = "completed";
          step.endedAt = e.timestamp;
          step.output = e.output;
          // Earlier attempts keep their own error; the step itself ended well.
          step.error = null;
        } else {
          attempt.outcome = e.type === "step_failed" ? "failed" : "retried";
          attempt.error = e.error;
          step.failedAttemptsCostUsd += e.cost.usd;
          step.error = e.error;
          step.status = e.type === "step_failed" ? "failed" : "retrying";
          if (e.type === "step_failed") step.endedAt = e.timestamp;
        }
        break;
      }
      case "child_run_started": {
        const step = newStep(e, e.input);
        step.childRunId = e.childRunId;
        break;
      }
      case "child_run_completed": {
        const step = stepOf(e.stepId);
        step.childStatus = e.status;
        step.status = e.status === "running" ? "running" : e.status;
        step.endedAt = e.timestamp;
        step.output = e.output;
        break;
      }
      case "waiting_for_human": {
        const step = newStep(e, { question: e.question, options: e.options });
        step.status = "waiting";
        step.human = {
          question: e.question,
          options: e.options,
          assignedTo: e.assignedTo,
          timeoutSeconds: e.timeoutSeconds,
          onTimeout: e.onTimeout,
          decision: null,
          decidedBy: null,
          note: null,
        };
        break;
      }
      case "human_decision": {
        const step = stepOf(e.stepId);
        step.status = "completed";
        step.endedAt = e.timestamp;
        step.output = { decision: e.decision, decidedBy: e.decidedBy, note: e.note ?? null };
        if (step.human) {
          step.human.decision = e.decision;
          step.human.decidedBy = e.decidedBy;
          step.human.note = e.note ?? null;
        }
        break;
      }
      case "run_completed":
        view.status = "completed";
        view.endedAt = e.timestamp;
        view.output = e.output;
        break;
      case "run_failed":
        view.status = "failed";
        view.endedAt = e.timestamp;
        view.error = e.error;
        break;
      default:
        assertNever(e);
    }
  }
  return view;
}

/** Steps that need the FDE's attention: they failed, or needed more than one attempt. */
export const isTroubled = (step: Step) => step.status === "failed" || step.attempts.length > 1;

export type { RunEvent };
