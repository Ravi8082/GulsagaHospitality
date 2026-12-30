import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import fs from "node:fs";
import path from "node:path";

export default defineConfig({
  plugins: [
    {
      name: "gulsaga-private-presentation",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/routes/__root.tsx")) {
          return code.replace("shellComponent: RootShell,", "");
        }
        if (id.endsWith("/src/routes/api.newsletter-otp.ts")) {
          return 'import { createFileRoute } from "@tanstack/react-router"; export const Route = createFileRoute("/api/newsletter-otp")({});';
        }
      },
      closeBundle() {
        const out = path.resolve(__dirname, "preview-dist");
        const from = path.join(out, "presentation.html");
        const to = path.join(out, "index.html");
        if (fs.existsSync(from)) fs.renameSync(from, to);
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  define: { "import.meta.env.VITE_PRESENTATION_PREVIEW": JSON.stringify("true") },
  build: {
    outDir: "preview-dist",
    sourcemap: false,
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, "presentation.html"),
    },
  },
});
