// Recorded runs for tests, typed once here.
import type { RunFile } from "../types/events";
import v7 from "../../public/data/runs/run_495db021ac8d.json";
import v7Calder from "../../public/data/runs/run_ecd7527594fb.json";
import v7Harbourline from "../../public/data/runs/run_6c271048e40c.json";
import v8 from "../../public/data/runs/run_fe5fca9bf5a7.json";
import v8Calder from "../../public/data/runs/run_98bcdf2ad9f6.json";
import v8Harbourline from "../../public/data/runs/run_0dbcb3f3e093.json";
import nightly from "../../public/data/runs/run_029b36f1dcbb.json";
import { buildRunView } from "./runView";
import type { RunTree } from "./runTree";

export const recorded = {
  v7: v7 as RunFile,
  v7Calder: v7Calder as RunFile,
  v7Harbourline: v7Harbourline as RunFile,
  v8: v8 as RunFile,
  v8Calder: v8Calder as RunFile,
  v8Harbourline: v8Harbourline as RunFile,
  nightly: nightly as unknown as RunFile,
};

export const treeOf = (root: RunFile, ...children: RunFile[]): RunTree => ({
  view: buildRunView(root),
  children: children.map((c) => ({ view: buildRunView(c), children: [] })),
});
