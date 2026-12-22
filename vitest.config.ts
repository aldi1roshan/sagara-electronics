import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // Throws outside the React server condition; irrelevant in tests.
  "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
};

export default defineConfig({
  test: {
    projects: [
      { plugins: [react()], resolve: { alias }, test: { name: "unit", environment: "jsdom", include: ["tests/unit/**/*.test.{ts,tsx}"], setupFiles: ["tests/support/dom.ts"], server: { deps: { inline: ["next-intl"] } } } },
      { resolve: { alias }, test: { name: "integration", environment: "node", include: ["tests/integration/**/*.test.ts"], testTimeout: 15_000, hookTimeout: 20_000 } },
    ],
  },
});
