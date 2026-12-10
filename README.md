# Runbook Lens

An interface for a Forward Deployed Engineer who has to answer a client about a recorded workflow run:
_"Why was vendor v0977 flagged for review? And what did this run cost us?"_

**Live:** https://runbook-lens.vercel.app · the original brief and data notes are in the first commit.

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # domain tests on the recorded runs, component tests with Testing Library
```

Node ^20.19 or >=22.12, as in the starter. CI runs format, typecheck, tests and build on every push.

## The user and the page

The FDE is technical but answers someone who is not. They want the answer first and the evidence one click away,
never a raw event log. The run page follows the layout of trace tools and of H Platform's session page:

```
Runs / invoice_reconciliation v7
invoice_reconciliation v7  (Completed)
Started · Duration · Total cost ($0.8019, $0.0144 + 2 child runs) · Steps (2 retried) · Human decision
[ banner when this version failed its evals ]
┌ Steps ─────────────────────────────┐ ┌ Overview | <selected step> ─────┐
│ one row per step, child runs open  │ │ evals: failed cases traced to   │
│ in place, "Failed or retried" with │ │ steps · amounts that did not    │
│ failed steps first                 │ │ match · decision · outcome ·    │
│                                    │ │ cost by run and category        │
└────────────────────────────────────┘ └─────────────────────────────────┘
```

| The FDE asks                     | They look at                                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| What happened, what did it cost? | The figures under the title, cost always with its child runs                              |
| Why was this vendor flagged?     | Overview: supplier vs ledger amount, share of the line and invoice; invoices open in full |
| What failed, and why?            | Steps filtered to failures, then each attempt with its error, cost and input              |
| Is this version safe?            | Eval banner, each failed case linked to the steps that handled it, Evals page             |

The run, the selected step and the filter live in the URL, so the FDE can send the exact view to a colleague.

## What I prioritised

1. **Numbers that do not lie.** A run's own events hold only its own cost: the scenario run costs $0.0144 alone and
   $0.8019 with its child runs. The nightly sync is "completed" with 6 failed batches. The header counts what a
   status hides and says what a cost includes.
2. **The business answer.** v8 changed the tolerance from 0.5% per line to 2% per invoice, and a 240.00 difference
   (19.67% of the line) went through with every step green. v8 had failed its evals on exactly that invoice; the
   run page traces the failed case to the steps that let it through.
3. **Steps, not events.** One pure fold (`src/domain/runView.ts`) turns 672 interleaved events into steps and
   attempts, including steps that start without `step_started` (child runs, human reviews).
4. **Why, per attempt.** Failed attempts are paid for, so each has its own error and cost. A step that failed the
   same way every time says that retrying did not help.

## Left out on purpose

- A workflow graph: these runs are linear with a few branches, a nested table reads better.
- Search, run list filters, export, annotations.
- Virtualizing the step table: 301 rows render fine.
- Runtime validation of the JSON: the types in `src/types` are the contract and data enters through one cast in
  `src/api/client.ts`. With a real backend I would validate there.

## Generic vs specific to invoices

| Works for any workflow                                      | Specific to `invoice_reconciliation`                 |
| ----------------------------------------------------------- | ---------------------------------------------------- |
| Steps, attempts, errors, costs, human decisions, child runs | "Amounts that did not match" (reads `discrepancies`) |
| Eval verdict, failed checks, expected vs actual             | Lines marked "in discrepancy" in an invoice          |
| Failed eval case linked to steps by its id                  | The Evals page's per-invoice table                   |

The eval link finds a case id among the step outputs, so it relies on case ids being business keys (invoice numbers
here). A child run uses the evals of the workflow that started it.

## Making it live with a real backend

This is a design; none of it is built here. The recorded files already have its shape: per run, an ordered event
log (ids 1 to N, no gaps) plus the agent runs it refers to.

**Storage (Postgres).**

| Table              | Holds                                                                         | Why                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `run_events`       | Append-only: `run_id`, `id`, `type`, `timestamp`, payload. Key `(run_id, id)` | The source of truth. "What is new" is `id > last id`                                                |
| `runs`             | One row per run: parent, status, cost with children, failed and retried steps | Updated in the same transaction as each event, so the run list reads one table instead of every log |
| `agent_runs`       | The actions of each computer-use agent run                                    | Loaded only when a step is opened                                                                   |
| `eval_experiments` | Results per workflow version                                                  | Read for the eval banner and the Evals page                                                         |

**Flow.**

```mermaid
sequenceDiagram
  participant E as Workflow engine
  participant DB as Postgres
  participant API as API
  participant UI as Run page
  UI->>API: GET /runs/:id/events
  API-->>UI: snapshot and last event id
  UI->>API: open SSE /runs/:id/events?after=<last id of the snapshot>
  E->>DB: insert event, update run summary (one transaction)
  DB-->>API: NOTIFY run_id
  API-->>UI: events after the last id
  Note over UI: appended to the query cache, folded by the same buildRunView
```

- **Resuming.** Each event is sent with its id. After a disconnection the browser reconnects by itself with
  `Last-Event-ID`, and the API replays from the table. A gap in ids means a lost event: refetch the snapshot.
- **Child runs.** `child_run_started` opens a stream for the child; its cost and status reach the parent's
  summary through the `runs` table.
- **When updates stop.** A run's stream closes after `run_completed` or `run_failed`. The page stops listening once
  the run and all its descendants have ended; the run then stays cached for good (`staleTime: Infinity`).
- **Quiet is not stuck.** A run waiting for a person stays open: show the deadline and the default on timeout. A
  heartbeat every few seconds lets the page say "no news for 2 minutes" instead of looking frozen.
- **Scale.** `LISTEN`/`NOTIFY` keeps the first version to one database. If event rates or the number of API
  instances outgrow it, a broker (Redis Streams, Kafka) sits between the engine and the API; the page does not
  change, it still reads events after its last id.

## Next, with more time

1. **Search across runs** for "v0977" or an invoice number, so the FDE lands on the run that holds the answer.
2. **Compare two runs of a workflow**, v7 and v8 side by side: what changed in the configuration (the tolerance)
   and what each run decided for the same vendor.
3. **A draft answer for the client, written by an LLM** from the run tree, where every sentence links to the step
   it comes from. The FDE edits and sends it.
4. **Failures grouped by cause, with a suggested fix**, for runs like the nightly sync: "2 batches need a GL account
   mapping, 4 were posted to a locked period". An LLM can draft the fix from the error and the step input.
5. **Workflow-specific panels as plugins.** Each workflow could register its own panels, like the amounts that did
   not match for invoices, so the core of the interface never names a field of one workflow.

## Data details worth knowing

- `error.retryable` is not reliable: PeriodLocked is marked retryable and was retried 3 times for nothing. The
  cause is in the input (`postingPeriod` 2026-09 in an October sync).
- The agent version also changed between v7 (3.2.1) and v8 (3.3.0), which the changelog does not mention.
- Experiments have no date, so the interface does not claim the evals ran before v8 was used.
- Percentages use the ledger amount as their base. Invoice amounts are EUR, platform costs are USD.

## Stack

React 19, Vite and TypeScript from the starter (strict, plus `noUncheckedIndexedAccess`). TanStack Query for loading
and caching, because that is where a live stream would write. React Router for state in the URL. CSS Modules with
light and dark tokens, Lucide icons, no UI library. Vitest and Testing Library. Every dependency supports the
starter's Node versions.

## Time

First commit at 16:43 (the starter as received). The git log shows when each part was done.
