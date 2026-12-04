import { defineConfig } from "vite"

// Relative base so the build works on GitHub Pages' /DebtQuest/ subpath
// (and anywhere else) without affecting local dev.
export default defineConfig({
  base: "./",
})
