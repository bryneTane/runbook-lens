# Runbook Lens

An interface for a Forward Deployed Engineer who has to answer a client about a recorded workflow run:
"Why was vendor v0977 flagged for review? And what did this run cost us?"

Live: https://runbook-lens.vercel.app. The original brief and data notes are in the first commit.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # domain tests on the recorded runs, component tests with Testing Library
```

Node ^20.19 or >=22.12, as in the starter. CI runs format, typecheck, tests and build on every push.

## Who it is for, and what it answers

The FDE is technical but answers someone who is not. They need the answer first and the evidence one click
away, never a raw event log. The run page follows the layout of the tools they already use for traces (and of H
Platform's own session page): a breadcrumb and the run's key figures, the steps right below them, and a side panel
with two tabs, the run overview and the selected step. Each part answers one question:

| Question                                                             | Where                                                                                                                                                          |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which run should I look at? Is anything wrong behind a green status? | Run list: failed and retried steps, failed evals, cost including child runs                                                                                    |
| What happened, what did it cost, is it OK?                           | Run header: status, duration, cost including child runs, failed and retried steps                                                                              |
| Why was this vendor flagged (or not)?                                | Run overview, "Amounts that did not match": supplier vs ledger amount, share of the line and of the invoice, what the run did with it; invoices open in full   |
| What happened, in order, and what failed?                            | Step table: one row per step, child runs open in place, "Failed or retried" filter with its count, failed steps first                                          |
| Why did this step end like this?                                     | Step panel: each attempt with its error, duration, cost and model; what the agent did; the question and decision of a human review; input and output as tables |
| Is this version change safe?                                         | A banner when the version failed its evals; each failed case traced to the steps of this run that handled it; the Evals page comparing versions case by case   |

The run, the selected step and the filter are in the URL, so the FDE can send the exact view to a colleague.

## What I prioritised, and why

1. **An honest header.** The obvious view of this data is wrong. A run's own events hold only its own cost: the
   scenario run costs $0.0144 alone and $0.8019 with its two child runs. The nightly sync is "completed" with 6
   failed batches out of 300. So the header counts what a status hides and always says what a cost includes.
2. **The business answer, not only the technical one.** v8 changed the tolerance from 0.5% per line to 2% per
   invoice. On 7 October a 240.00 difference (19.67% of the line, 1.16% of the invoice) was accepted and posted
   without asking anyone, with every step green. v8 had failed its evals (discrepancy_recall 0, needs 1) on exactly
   these invoices, and the run page traces that failed case to the steps that let it through.
3. **Steps, not events.** One pure fold (`src/domain/runView.ts`) groups events per step and attempt. It handles
   interleaved concurrent steps and steps that start without `step_started` (child runs, human reviews). Finding
   the 6 failures among 672 events is one click.
4. **Why, per attempt.** Retries are separate attempts with their own error and cost, because failed attempts are
   paid for. A step that failed with the same error on every attempt says that retrying did not help.

## Left out on purpose

- A graph of the workflow: these runs are linear with a few branches, and a nested table reads better.
- Live updates (designed below), search across runs, run list filters, export, annotations.
- Virtualizing the step table: 301 rows render without trouble. Past a few thousand I would virtualize.
- Runtime validation of the JSON. The types in `src/types` are the backend contract, and the data enters through
  one cast in `src/api/client.ts`. With a real backend I would validate there.

## Data details worth knowing

- `error.retryable` is not reliable: PeriodLocked is marked retryable and was retried 3 times for nothing. The
  cause is in the input (`postingPeriod` 2026-09 in a sync of October entries), so the input opens next to a
  failed step.
- The agent version also changed between v7 (3.2.1) and v8 (3.3.0), which the changelog does not mention.
- Experiments have no date, so the interface does not claim the evals ran before v8 was used.
- An experiment is tied to a workflow version, not to a step. The interface links a failed case to a run by finding
  the case id among the step outputs, without knowing the workflow's fields. That works because the case ids here
  are business keys (invoice numbers); ids that exist only in the eval dataset would match nothing. A child run
  uses the evals of the workflow that started it.
- The eval types in `src/types/evals.ts` are shaped for invoices, while only `caseId`, `checks`, `metrics` and
  `passed` matter to the platform. The interface reads checks and expected values generically, except the Evals
  page's per-case table and the "Amounts that did not match" section, which are specific to invoice reconciliation.
- Percentages use the ledger amount as their base. Invoice amounts are EUR, platform costs are USD.

## Making it live

- **Transport.** Load a snapshot of the run's events, then subscribe to new events after the last event id with
  Server-Sent Events, resuming with `Last-Event-ID` after a reconnection. Event ids are sequential per run, so a
  gap can be detected and refetched.
- **State.** New events are appended to the run's events in the TanStack Query cache (`setQueryData`) and folded
  by the same `buildRunView`, so every view of that run updates. A child run gets its own subscription when its
  `child_run_started` arrives.
- **When updates stop.** A run's stream closes at `run_completed` or `run_failed`. The view stops listening once
  the run and all its descendants have ended, and from then on the run stays cached (`staleTime: Infinity`). A
  run waiting for a person is still open but quiet: show the deadline and what happens on timeout. A heartbeat
  lets the interface say "no news for 2 minutes" instead of looking stuck.
- **Scale.** Counts such as failed steps and total cost should come from the backend in the run list, instead of
  the client loading every run file as it does here.

## Next, with more time

1. Search across runs ("v0977", an invoice number), so the FDE lands on the run that holds the answer.
2. Move workflow-specific views such as "Amounts that did not match" behind a registry keyed by workflow, so other
   workflows show only the generic parts, and make the eval types generic over a case's input and expected value.
3. Flag discrepancies that a new version treats differently, by replaying the previous version's rule.
4. A plain-language summary of one run that the FDE can send to the client.

## Stack

React 19, Vite and TypeScript from the starter (strict, plus `noUncheckedIndexedAccess`). TanStack Query for
loading and caching, because that is where a live stream would write. React Router for state in the URL. CSS
Modules with light and dark tokens, no UI library. Vitest and Testing Library. Every dependency supports the
starter's Node versions.

## Time

First commit at 16:43 (the starter as received). The git log shows when each part was done.
