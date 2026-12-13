import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5177, host: "localhost" },
  preview: { port: 4177, host: "localhost", strictPort: true },
  build: { outDir: "dist", sourcemap: false },
});