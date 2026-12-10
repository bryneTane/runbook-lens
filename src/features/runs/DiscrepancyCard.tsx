import { findDiscrepancies, hasHumanReview } from "../../domain/discrepancies";
import type { RunTree } from "../../domain/runTree";
import styles from "./RunSummary.module.css";

const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Why was a vendor flagged, or why wasn't it: the amounts that did not match, and what the run did with them. */
export function DiscrepancyCard({ tree }: { tree: RunTree }) {
  const found = findDiscrepancies(tree);
  if (found.length === 0) return null;
  const passedSilently = found.some((d) => d.withinTolerance) && !hasHumanReview(tree);

  return (
    <article className={`${styles.card} ${styles.wide}`} aria-labelledby="discrepancies-title">
      <h2 id="discrepancies-title">Amounts that did not match</h2>
      {passedSilently && (
        <p className={styles.failed}>
          <strong>Accepted as within tolerance and posted without asking anyone.</strong>
        </p>
      )}
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Vendor</th>
              <th scope="col">Invoice line</th>
              <th scope="col" className="num">
                Supplier
              </th>
              <th scope="col" className="num">
                Ledger
              </th>
              <th scope="col" className="num">
                Difference
              </th>
              <th scope="col">Within tolerance?</th>
            </tr>
          </thead>
          <tbody>
            {found.map((d) => (
              <tr key={`${d.runId}-${d.invoiceNumber}-${d.line}`}>
                <td>{d.vendorId}</td>
                <td>
                  <code>{d.invoiceNumber}</code> line {d.line}: {d.description}
                </td>
                <td className="num">{amount.format(d.portalAmount)}</td>
                <td className="num">{amount.format(d.ledgerAmount)}</td>
                <td className="num">
                  {amount.format(d.difference)}
                  {d.differencePct !== null && <> ({d.differencePct}% of the line</>}
                  {d.invoiceDifferencePct !== null && <>, {d.invoiceDifferencePct}% of the invoice</>}
                  {d.differencePct !== null && ")"}
                </td>
                <td className={d.withinTolerance ? styles.retried : styles.failed}>
                  {d.withinTolerance ? "Yes, accepted" : "No, sent for review"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
