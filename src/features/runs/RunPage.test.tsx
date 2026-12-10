// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../App";
import { renderAt } from "../../test/render";

describe("run page", () => {
  it("answers why v0977 was flagged and what the run cost, from the overview down to the discrepancy", async () => {
    const user = userEvent.setup();
    renderAt("/runs/run_495db021ac8d", <App />);

    expect(await screen.findByRole("heading", { level: 1, name: "invoice_reconciliation v7" })).toBeTruthy();
    const header = screen.getByRole("banner", { name: "invoice_reconciliation v7" });
    expect(within(header).getByText("$0.8019")).toBeTruthy();
    expect(within(header).getByText("$0.0144 + 2 child runs")).toBeTruthy();
    const overview = screen.getByRole("tabpanel", { name: "Overview" });
    const discrepancies = within(overview).getByRole("region", { name: "Amounts that did not match" });
    expect(within(discrepancies).getByText("Outside tolerance, sent for review")).toBeTruthy();
    expect(within(discrepancies).getByText(/Freight surcharge, September/)).toBeTruthy();
    const decision = within(overview).getByRole("region", { name: "Human decision" });
    expect(within(decision).getByText("post_matched_only")).toBeTruthy();
    const cost = within(overview).getByRole("region", { name: "Cost" });
    expect(within(cost).getByText("$0.8019")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: /Show the steps of child run run_6c271048e40c/ }));
    await user.click(screen.getByRole("button", { name: "match_invoice_lines" }));
    const detail = screen.getByRole("tabpanel", { name: "match_invoice_lines" });
    const output = within(detail).getByRole("region", { name: "Output" });
    expect(within(output).getByText("Freight surcharge, September")).toBeTruthy();
    expect(within(output).getByText("1180")).toBeTruthy();
    expect(within(output).getByText("1000")).toBeTruthy();

    await user.keyboard("{Escape}");
    expect(screen.getByRole("tabpanel", { name: "Overview" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "match_invoice_lines" })).toBeNull();
  });

  it("filters a 301-step run down to the steps that failed or were retried", async () => {
    const user = userEvent.setup();
    renderAt("/runs/run_029b36f1dcbb", <App />);
    const steps = await screen.findByRole("region", { name: "Steps" });
    expect(within(steps).getAllByRole("row")).toHaveLength(302);

    await user.click(within(steps).getByRole("button", { name: /Failed or retried/ }));
    const rows = within(steps).getAllByRole("row").slice(1);
    expect(rows.length).toBeLessThan(40);
    expect(rows.filter((r) => within(r).queryByText("Failed"))).toHaveLength(6);
    expect(within(rows[0]!).getByText("Failed")).toBeTruthy();
  });

  it("leads back to the run list and the parent run, with Runs as the current section", async () => {
    renderAt("/runs/run_6c271048e40c", <App />);
    const trail = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(within(trail).getByRole("link", { name: "Runs" }).getAttribute("href")).toBe("/runs");
    expect(within(trail).getByRole("link", { name: "invoice_reconciliation v7" }).getAttribute("href")).toBe(
      "/runs/run_495db021ac8d",
    );
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(within(main).getByRole("link", { name: "Runs" }).getAttribute("aria-current")).toBe("page");
  });

  it("shows each attempt of a retried agent step with its error, cost and what the agent did", async () => {
    renderAt("/runs/run_6c271048e40c?step=run_6c271048e40c:run_agent-1", <App />);
    const detail = await screen.findByRole("tabpanel", { name: "run_agent" });
    expect(within(detail).getByText("Failed, retried")).toBeTruthy();
    expect(within(detail).getByText(/MFA code not received/)).toBeTruthy();
    expect(within(detail).getAllByText(/\$0\.0896/).length).toBeGreaterThan(0);
  });

  it("opens an invoice an agent read in a modal, pointing at the line in discrepancy", async () => {
    const user = userEvent.setup();
    renderAt("/runs/run_6c271048e40c?step=run_6c271048e40c:run_agent-1", <App />);
    const detail = await screen.findByRole("tabpanel", { name: "run_agent" });
    await user.click(
      within(within(detail).getByRole("region", { name: "Output" })).getByRole("button", { name: "View invoice" }),
    );

    const invoice = screen.getByRole("dialog", { name: "Invoice INV-HH-2609-031" });
    const flagged = within(invoice)
      .getByText(/Freight surcharge, September/)
      .closest("tr")!;
    expect(within(flagged).getByText("· in discrepancy")).toBeTruthy();
    expect(within(flagged).getAllByText("€1,180.00")).toHaveLength(2);

    await user.click(within(invoice).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("warns that a green v8 run comes from a version that failed its evals", async () => {
    renderAt("/runs/run_fe5fca9bf5a7", <App />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/v8 failed its evals/);
    expect(alert.textContent).toMatch(/discrepancy_recall 0, needs 1/);
    const evals = screen.getByRole("region", { name: "Evals" });
    expect(within(evals).getByText(/failed its evals: 2 of 5 test cases wrong/)).toBeTruthy();
    expect(within(evals).getByText("needsReview: expected true, got false")).toBeTruthy();
    expect(within(evals).getByText("Not in this run: INV-HH-2609-031.")).toBeTruthy();

    await userEvent.setup().click(within(evals).getByRole("button", { name: "match_invoice_lines" }));
    expect(screen.getByRole("tabpanel", { name: "match_invoice_lines" })).toBeTruthy();
  });

  it("applies the parent's evals to a child run, and splits its cost by category", async () => {
    renderAt("/runs/run_0dbcb3f3e093", <App />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/invoice_reconciliation v8 failed its evals/);
    const cost = screen.getByRole("region", { name: "Cost" });
    expect(within(cost).getByText("Model inference")).toBeTruthy();
  });

  it("says so when the run does not exist", async () => {
    renderAt("/runs/run_nope", <App />);
    expect(await screen.findByRole("alert")).toBeTruthy();
  });
});
