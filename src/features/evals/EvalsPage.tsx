import { useQuery } from "@tanstack/react-query";
import { evalsQuery } from "../../api/queries";
import { compareCases } from "../../domain/evals";
import { formatUsd } from "../../domain/format";
import { QueryState } from "../../ui/QueryState";
import styles from "./EvalsPage.module.css";

/** Is a version change safe? Each version's eval results on the same test invoices, side by side. */
export function EvalsPage() {
  const evals = useQuery(evalsQuery);
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>Evals</h1>
      <QueryState query={evals}>
        {({ dataset, experiments }) => {
          const metricNames = [...new Set(experiments.flatMap((e) => e.metrics.map((m) => m.name)))];
          return (
            <>
              <p className={styles.muted}>
                {dataset.workflow}, dataset <code>{dataset.datasetId}</code>: {dataset.cases.length} invoices with a
                known answer.
              </p>
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <caption>Metrics</caption>
                  <thead>
                    <tr>
                      <th scope="col">Metric</th>
                      {experiments.map((e) => (
                        <th key={e.experimentId} scope="col" className="num">
                          {e.workflowVersion}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Overall</th>
                      {experiments.map((e) => (
                        <td key={e.experimentId} className={`num ${e.passed ? styles.ok : styles.bad}`}>
                          {e.passed ? "Passed" : "Failed"}
                        </td>
                      ))}
                    </tr>
                    {metricNames.map((name) => (
                      <tr key={name}>
                        <th scope="row">{name}</th>
                        {experiments.map((e) => {
                          const m = e.metrics.find((x) => x.name === name);
                          return (
                            <td key={e.experimentId} className={`num ${m?.passed ? "" : styles.bad}`}>
                              {m ? `${m.value} (needs ${m.threshold})` : "–"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr>
                      <th scope="row">Cost of the eval run</th>
                      {experiments.map((e) => (
                        <td key={e.experimentId} className="num">
                          {formatUsd(e.totalCostUsd)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <caption>Should each invoice be flagged for review?</caption>
                  <thead>
                    <tr>
                      <th scope="col">Invoice</th>
                      <th scope="col">Vendor</th>
                      <th scope="col">Expected</th>
                      {experiments.map((e) => (
                        <th key={e.experimentId} scope="col">
                          {e.workflowVersion}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {compareCases(dataset, experiments).map((c) => (
                      <tr key={c.caseId}>
                        <th scope="row">
                          <code>{c.caseId}</code>
                        </th>
                        <td>{c.vendorId}</td>
                        <td>{c.shouldBeFlagged ? "Flag" : "No flag"}</td>
                        {c.results.map((r, i) => (
                          <td key={i} className={r.correct ? undefined : styles.bad}>
                            {r.flagged ? "Flagged" : "Not flagged"}
                            {!r.correct && " (wrong)"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          );
        }}
      </QueryState>
    </section>
  );
}
