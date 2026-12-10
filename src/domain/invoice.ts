import type { Invoice } from "../types/evals";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Invoices appear in many step inputs and outputs; they are recognised by the shape of the Invoice contract. */
export function isInvoice(value: unknown): value is Invoice {
  return (
    isRecord(value) &&
    typeof value.invoiceNumber === "string" &&
    typeof value.vendorId === "string" &&
    typeof value.currency === "string" &&
    typeof value.total === "number" &&
    Array.isArray(value.lines)
  );
}
