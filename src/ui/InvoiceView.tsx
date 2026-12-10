import { FileText } from "lucide-react";
import { createContext, useContext, useState } from "react";
import type { Invoice } from "../types/evals";
import { Modal } from "./Modal";
import styles from "./InvoiceView.module.css";

/** Invoice lines the run found in discrepancy, by invoice number, so an opened invoice can point at them. */
export const InvoiceHighlights = createContext<ReadonlyMap<string, ReadonlySet<number>>>(new Map());

const money = (invoice: Invoice, amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: invoice.currency }).format(amount);

/** One line per invoice where space is short; the full invoice opens in a modal. */
export function InvoiceView({ invoice, source }: { invoice: Invoice; source?: string }) {
  const [open, setOpen] = useState(false);
  const flagged = useContext(InvoiceHighlights).get(invoice.invoiceNumber);

  return (
    <div className={styles.summary}>
      <span>
        <code>{invoice.invoiceNumber}</code> · {invoice.vendorId} · {invoice.issueDate} · {invoice.lines.length} lines ·{" "}
        <span className="num">{money(invoice, invoice.total)}</span>
        {flagged && <span className={styles.flag}> · line {[...flagged].join(", ")} in discrepancy</span>}
      </span>
      <button type="button" className={`${styles.open} with-icon`} onClick={() => setOpen(true)}>
        <FileText size={14} aria-hidden /> View invoice
      </button>
      {open && (
        <Modal
          title={`Invoice ${invoice.invoiceNumber}`}
          subtitle={[invoice.vendorId, `issued ${invoice.issueDate}`, source].filter(Boolean).join(" · ")}
          onClose={() => setOpen(false)}
        >
          <table className={styles.lines}>
            <thead>
              <tr>
                <th scope="col" className="num">
                  Line
                </th>
                <th scope="col">Description</th>
                <th scope="col" className="num">
                  Quantity
                </th>
                <th scope="col" className="num">
                  Unit price
                </th>
                <th scope="col" className="num">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line) => (
                <tr key={line.line} className={flagged?.has(line.line) ? styles.flagged : undefined}>
                  <td className="num">{line.line}</td>
                  <td>
                    {line.description}
                    {flagged?.has(line.line) && <span className={styles.flag}> · in discrepancy</span>}
                  </td>
                  <td className="num">{line.quantity}</td>
                  <td className="num">{money(invoice, line.unitPrice)}</td>
                  <td className="num">{money(invoice, line.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={4}>
                  Total
                </th>
                <td className="num">{money(invoice, invoice.total)}</td>
              </tr>
            </tfoot>
          </table>
        </Modal>
      )}
    </div>
  );
}
