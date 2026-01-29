import { defineConfig } from "vite";
import { resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

// Config for building code.ts (Figma main thread - no DOM)
export default defineConfig({
  build: {
    target: "es2017",
    outDir: resolve(__dirname, "dist"),
    emptyOutDir: false,
    minify: false,
    rollupOptions: {
      input: resolve(__dirname, "src/code.ts"),
      output: {
        entryFileNames: "code.js",
        format: "iife",
      },
    },
  },
});
