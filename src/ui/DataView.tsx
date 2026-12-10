import { isInvoice } from "../domain/invoice";
import { InvoiceView } from "./InvoiceView";
import styles from "./DataView.module.css";

/**
 * Shows a step's input or output as an FDE reads it: fields as labeled values, invoices as one line that opens the
 * full invoice, lists of flat records as tables (discrepancies), and anything deeper as indented fields. Never
 * executes or renders HTML.
 */
export function DataView({ value }: { value: unknown }) {
  return <Value value={value} depth={0} />;
}

type Row = Record<string, unknown>;
const isRecord = (v: unknown): v is Row => typeof v === "object" && v !== null && !Array.isArray(v);
const isScalar = (v: unknown) => v === null || typeof v !== "object";

function Value({ value, depth, label }: { value: unknown; depth: number; label?: string }) {
  if (isInvoice(value)) return <InvoiceView invoice={value} source={label} />;
  if (value === null || value === undefined) return <span className={styles.empty}>none</span>;
  if (typeof value === "boolean") return <span className={value ? styles.yes : styles.no}>{String(value)}</span>;
  if (isScalar(value)) return <span>{String(value)}</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className={styles.empty}>empty list</span>;
    if (value.every(isScalar)) return <span>{value.map(String).join(", ")}</span>;
    if (value.every(isInvoice))
      return (
        <ul className={styles.invoices}>
          {value.map((invoice) => (
            <li key={invoice.invoiceNumber}>
              <InvoiceView invoice={invoice} source={label} />
            </li>
          ))}
        </ul>
      );
    if (value.every((v) => isRecord(v) && Object.values(v).every(isScalar)))
      return <RecordTable rows={value as Row[]} />;
    return (
      <ol className={styles.list}>
        {value.map((v, i) => (
          <li key={i}>
            <Value value={v} depth={depth + 1} />
          </li>
        ))}
      </ol>
    );
  }
  if (depth > 4) return <code>{JSON.stringify(value)}</code>;
  return (
    <dl className={styles.fields}>
      {Object.entries(value as Row).map(([k, v]) => (
        <div key={k} className={styles.field}>
          <dt>{k}</dt>
          <dd>
            <Value value={v} depth={depth + 1} label={k} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function RecordTable({ rows }: { rows: Row[] }) {
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c} className={typeof r[c] === "number" ? "num" : undefined}>
                  <Value value={r[c]} depth={9} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
