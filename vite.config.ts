import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { tmpdir } from "node:os";
import { join } from "node:path";

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ["pptx-preview", "echarts", "dompurify", "jszip"] },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reportsDirectory: join(tmpdir(), "folio-coverage"),
      include: ["src/lib/*.ts"],
      exclude: ["src/lib/*.test.ts"],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
