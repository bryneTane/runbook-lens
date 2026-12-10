// Types for the static files in public/data. Every timestamp is an ISO 8601 string in UTC.

export type RunStatus = "running" | "completed" | "failed";
export type StepType = "agent" | "task" | "child_run" | "human_review";

/** One entry in runs.json. */
export interface RunListEntry {
  runId: string;
  workflow: string;
  version: string;
  /** Set for child runs. */
  parentRunId: string | null;
  /** The parent's step that started this child run. */
  parentStepId: string | null;
  status: RunStatus;
  startedAt: string;
  endedAt: string | null;
  eventCount: number;
  /** Path of the run file, relative to /data/. */
  file: string;
}

export interface RunList {
  client: string;
  runs: RunListEntry[];
}

export interface Cost {
  usd: number;
  breakdown: { inference: number; environment: number; proxy: number; thirdPartyApi: number };
}

export interface Tokens {
  input: number;
  output: number;
}

export interface StepError {
  type: string;
  message: string;
  /** On step_failed: whether the error could succeed on retry (false = gave up immediately). */
  retryable?: boolean;
}

/** Fields every event has. `id` is the event's position in its run (1, 2, 3...). */
interface Base {
  id: number;
  runId: string;
  timestamp: string;
}

/** Fields every step event has. One step can have several attempts. */
interface StepBase extends Base {
  stepId: string;
  stepName: string;
  stepType: StepType;
}

/** Usage reported when an attempt ends. Tokens, model and agentRunId only appear where relevant. */
interface AttemptUsage {
  cost: Cost;
  tokens?: Tokens;
  model?: string;
  /** For agent steps: the agent run behind this attempt (details in RunFile.agentRuns). */
  agentRunId?: string;
}

export interface RunStarted extends Base {
  type: "run_started";
  workflow: string;
  version: string;
  parentRunId: string | null;
  parentStepId: string | null;
  input: unknown;
  /** What changed in this version, when recorded. */
  changelog?: string;
}

export interface StepStarted extends StepBase {
  type: "step_started";
  attempt: number;
  input: unknown;
}

export interface StepAttemptFailed extends StepBase, AttemptUsage {
  type: "step_attempt_failed";
  attempt: number;
  error: StepError;
  willRetry: true;
  retryInSeconds: number;
}

export interface StepCompleted extends StepBase, AttemptUsage {
  type: "step_completed";
  attempt: number;
  output: unknown;
}

export interface StepFailed extends StepBase, AttemptUsage {
  type: "step_failed";
  attempt: number;
  error: StepError;
}

export interface ChildRunStarted extends StepBase {
  type: "child_run_started";
  childRunId: string;
  input: unknown;
}

export interface ChildRunCompleted extends StepBase {
  type: "child_run_completed";
  childRunId: string;
  status: RunStatus;
  output: unknown;
}

export interface WaitingForHuman extends StepBase {
  type: "waiting_for_human";
  question: string;
  options: string[];
  assignedTo: string;
  timeoutSeconds: number;
  onTimeout: string;
}

export interface HumanDecision extends StepBase {
  type: "human_decision";
  decision: string;
  decidedBy: string;
  note?: string;
}

export interface RunCompleted extends Base {
  type: "run_completed";
  status: "completed";
  output: unknown;
}

export interface RunFailed extends Base {
  type: "run_failed";
  status: "failed";
  error: StepError;
}

export type RunEvent =
  | RunStarted
  | StepStarted
  | StepAttemptFailed
  | StepCompleted
  | StepFailed
  | ChildRunStarted
  | ChildRunCompleted
  | WaitingForHuman
  | HumanDecision
  | RunCompleted
  | RunFailed;

export type RunEventType = RunEvent["type"];

/** A computer-use agent run behind one attempt of an agent step. */
export interface AgentRun {
  agentRunId: string;
  url: string;
  agent: string;
  agentVersion: string;
  environment: string;
  status: "completed" | "failed";
  startedAt: string;
  endedAt: string;
  stepCount: number;
  actions: { at: string; action: string; detail: string }[];
  output: unknown;
  error: string | null;
  /** The workflow run, step and attempt this agent run belongs to. */
  runId: string;
  stepId: string;
  attempt: number;
}

/** One file under public/data/runs/. */
export interface RunFile {
  runId: string;
  workflow: string;
  version: string;
  parentRunId: string | null;
  events: RunEvent[];
  agentRuns: Record<string, AgentRun>;
}
