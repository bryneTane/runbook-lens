import { defineConfig } from "vitest/config";

// Domain tests run in Node; a component test opts into a DOM with `// @vitest-environment jsdom`.
export default defineConfig({ test: { environment: "node", setupFiles: ["src/test/setup.ts"] } });
