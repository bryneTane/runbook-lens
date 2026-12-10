# Inspecting agent workflow runs (front-end take-home)

**Time limit: about 2 hours.** Please don't go over. If you do, tell us in your README.

This stage is a take-home exercise followed by a 45-minute conversation with Abai, who leads the H Platform. We've deliberately given you more than fits in 2 hours, and choosing what to build is part of the exercise. You get a small React and TypeScript starter with recorded data from our platform; there's no backend to set up. Use AI tools and libraries the way you would at work. We're most interested in how you work out who the user is and what they need, what you choose to build for them, and how you explain your trade-offs. In the conversation you'll walk us through your work using your own interface.

## About the product

H Platform is where engineers build, deploy and watch long-running agent workflows. One run can call AI agents that operate a computer (logging into supplier portals, reading invoices), start child workflows, wait on timers, retry failed steps and pause for a human decision.

## Who you're building for

A Forward Deployed Engineer (FDE), or a customer's own engineer, who built a workflow for a client and keeps it running. They're technical and know what a retry is, but they don't want to read raw event history. They mostly use the platform to start runs, watch them, and work out what went wrong.

## A typical moment

`invoice_reconciliation` has just run for a client's finance team. The finance lead messages the FDE: *"Why was vendor v0977 flagged for review? And what did this run cost us?"* The FDE opens the run to answer.

## What FDEs tell us they need

- Inspect a run: what happened, in what order, and what is happening now.
- Look into failures and retries: what failed, why, and how many attempts it took.
- See the detail of every step: status, duration, attempts, inputs and outputs, failure reason.
- Explain to a client what a run, or part of it, cost.
- Make changes reliably by checking eval results.
- Get into child workflows and the agent runs behind a step.
- Find the few failures in a large run with hundreds of steps.

That's more than fits in 2 hours, on purpose. **Pick what matters most for this user, build that well, and tell us why.**

## Your task

Build an interface on the recorded runs in this starter that helps the FDE answer questions like the ones above. **You don't have to build a graph; pick whatever view answers these questions best.** The data is static: there's no backend, and nothing needs to update live.

## What to send us

1. Your working UI (repo link or zip), with instructions to run it.
2. A short README (a page is plenty) covering:
   - which user needs you prioritised, and why;
   - what you left out on purpose;
   - how you'd make it live with a real backend, and when updates would stop;
   - what you'd do next with more time.

## What we look for

Mostly, that you understood the user, made sensible choices about what to build, and that it's clear which question each part of your UI answers. Clean React and TypeScript helps, but clear and correct beats polished. In the 45-minute review you'll use your own UI to answer a few questions as if we were the FDE or their client, then we'll talk through your decisions and how it'd be extended to suit a live backend.

## Practical notes

- Use React and TypeScript, starting from this starter. Restructure it however you like.
- Use any libraries or AI tools you'd use at work (including a test runner), and be ready to say why.
- Make reasonable assumptions about the user and write them in your README rather than waiting for answers. You're welcome to email questions too.

---

## Running it

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + production build
```

The starter is a deliberately bare placeholder: a run picker and the raw event list for the selected run (`src/App.tsx`). Data loading is in `src/api.ts`, and types for every file are in `src/types/`.

## The data

Everything is static JSON under `public/data/`, served at `/data/...`. Treat these files as what the backend returns; anything after that is yours. The file types are in `src/types/events.ts` and `src/types/evals.ts`.

```
public/data/
  runs.json              the run list: one entry per run, including child runs
  runs/<runId>.json      one run: its event log, plus details of the agent runs it used
  evals/dataset.json     frozen invoice cases with inputs and expected review decisions
  evals/experiments.json recorded experiment results for two workflow versions on those cases
```

There are 7 runs for one client (`brightwater`):

- `invoice_reconciliation` v7 on 6 Oct, with two `reconcile_vendor` child runs (the scenario above);
- `invoice_reconciliation` v8 on 7 Oct, the next version of the same workflow, with its two child runs;
- `nightly_ledger_sync` v3 on 6 Oct, a large run with 300 steps.

Each run file has `runId`, `workflow`, `version`, `parentRunId`, `events` (in time order) and `agentRuns`. An event looks like this:

```json
{
  "id": 3,
  "runId": "run_6c271048e40c",
  "timestamp": "2026-10-06T06:02:30.064Z",
  "type": "step_attempt_failed",
  "stepId": "run_agent-1",
  "stepName": "run_agent",
  "stepType": "agent",
  "attempt": 1,
  "error": { "type": "AgentRunFailed", "message": "Agent run ar_2b2ad8402af5 failed: MFA code not received within 120s; portal login not completed" },
  "willRetry": true,
  "retryInSeconds": 5,
  "cost": { "usd": 0.089647, "breakdown": { "inference": 0.035946, "environment": 0.044303, "proxy": 0.009398, "thirdPartyApi": 0 } },
  "tokens": { "input": 41656, "output": 819 },
  "model": "agent-model-standard",
  "agentRunId": "ar_2b2ad8402af5"
}
```

Event types: `run_started`, `step_started`, `step_attempt_failed`, `step_completed`, `step_failed`, `child_run_started`, `child_run_completed`, `waiting_for_human`, `human_decision` and `run_completed`. A few things worth knowing:

- Events about a step share its `stepId`. Every attempt has its own `step_started` and ends with `step_attempt_failed` (it will be retried), `step_completed` or `step_failed` (it gave up).
- Cost, tokens and the agent run are reported on the event that ends each attempt. Prices are illustrative.
- `stepType` is `agent` (a computer-use agent, e.g. logging into a supplier portal), `task`, `child_run` or `human_review`. For agent steps, `agentRuns[agentRunId]` has what the agent did.
- A child run is a run of its own, in its own file. Its `parentRunId` points back to the parent, and the parent's `child_run_started` event gives its `childRunId`. A run's events only cover its own steps, not its children's.
- The version's changelog, when recorded, is on `run_started`.
- Experiments reference a frozen dataset by `datasetId` and `datasetVersion`. Join results to invoices by `caseId`. Each result includes the actual extraction, review decision, check results and simulated cost. The supplier invoice snapshot supplies the reference for extraction accuracy.
