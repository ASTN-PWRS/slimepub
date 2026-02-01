import { defineConfig } from "vite";

export default defineConfig({
  root: "resources",
  base: "/",
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
  build: {
    outDir: "../public/js", // ← ここがポイント
    emptyOutDir: true,
    rollupOptions: {
      input: "resources/js/main.js",
    },
  },
});
