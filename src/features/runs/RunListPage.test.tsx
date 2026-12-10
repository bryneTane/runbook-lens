// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { App } from "../../App";
import { renderAt } from "../../test/render";

it("lists top-level runs with what a completed status hides and the cost including child runs", async () => {
  renderAt("/", <App />);
  const nightly = (await screen.findByRole("link", { name: /nightly_ledger_sync/ })).closest("tr")!;
  expect(within(nightly).getByText("Completed")).toBeTruthy();
  expect(await within(nightly).findByText("6 failed steps")).toBeTruthy();

  const rows = screen.getAllByRole("row");
  expect(rows).toHaveLength(4);
  const v7 = rows.find((r) => r.textContent?.includes("run_495db021ac8d"))!;
  expect(await within(v7).findByText("$0.8019")).toBeTruthy();
  const v8 = rows.find((r) => r.textContent?.includes("run_fe5fca9bf5a7"))!;
  expect(await within(v8).findByText("v8 failed its evals")).toBeTruthy();
});
