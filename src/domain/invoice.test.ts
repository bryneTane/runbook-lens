import { expect, it } from "vitest";
import { isInvoice } from "./invoice";
import { recorded } from "./testRuns";

it("recognises the invoice an agent read from a supplier portal, and nothing that merely has an invoice number", () => {
  const read = recorded.v7Harbourline.events.find((e) => e.type === "step_completed" && e.stepName === "run_agent");
  const output = read && "output" in read ? (read.output as { invoice: unknown }) : null;
  expect(isInvoice(output?.invoice)).toBe(true);
  expect(isInvoice({ invoiceNumber: "INV-HH-2609-031", line: 4 })).toBe(false);
});
