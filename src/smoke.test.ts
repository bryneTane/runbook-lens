import { expect, it } from "vitest";
import runs from "../public/data/runs.json";

it("ships the recorded runs", () => {
  expect(runs.runs.length).toBeGreaterThan(0);
});
