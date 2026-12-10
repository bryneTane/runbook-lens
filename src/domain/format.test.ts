import { expect, it } from "vitest";
import { formatDuration, formatUsd } from "./format";

it("keeps sub-cent costs readable", () => {
  expect(formatUsd(0.0144)).toBe("$0.0144");
  expect(formatUsd(0.8019)).toBe("$0.8019");
});

it("formats durations at the scale an FDE reads them", () => {
  expect(formatDuration(850)).toBe("850 ms");
  expect(formatDuration(4_200)).toBe("4.2 s");
  expect(formatDuration(249_000)).toBe("4 min 9 s");
  expect(formatDuration(null)).toBe("running");
});
