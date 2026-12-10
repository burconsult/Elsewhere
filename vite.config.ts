import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  appType: "mpa",
  plugins: [react()],
  server: { watch: { usePolling: true, interval: 300 } },
});
