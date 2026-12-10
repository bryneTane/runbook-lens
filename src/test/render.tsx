import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { createQueryClient } from "../api/queries";

// Serves public/data to fetch, so components are tested against the recorded runs.
const files = import.meta.glob("../../public/data/**/*.json", { eager: true, import: "default" });

export function serveRecordedData() {
  vi.stubGlobal("fetch", async (url: string) => {
    const body = files[`../../public${url}`];
    return body === undefined ? new Response("", { status: 404 }) : Response.json(body);
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

export function renderAt(path: string, ui: ReactElement) {
  serveRecordedData();
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}
