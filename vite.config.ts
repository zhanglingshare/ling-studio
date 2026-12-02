import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const pages = process.env.GITHUB_PAGES === "1";

export default defineConfig({
  plugins: [react()],
  base: pages ? "/ling-studio/" : "./",
  server: { host: "127.0.0.1", port: 43123, strictPort: true },
  preview: { host: "127.0.0.1", port: 43123, strictPort: true },
});
