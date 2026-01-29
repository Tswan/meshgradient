import { defineConfig } from "vite";

// Config for building code.ts (Figma main thread - no DOM)
export default defineConfig({
  build: {
    target: "es2017",
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: "src/code.ts",
      formats: ["iife"],
      name: "code",
      fileName: () => "code.js",
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
