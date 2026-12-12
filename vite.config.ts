// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const localStudio = process.env["VIRALCLIP_LOCAL"] === "1";
const backend = "http://127.0.0.1:8010";

export default defineConfig({
  ...(process.env["VERCEL"] === "1" ? { nitro: { preset: "vercel" } } : {}),
  vite: localStudio
    ? {
        server: {
          host: "127.0.0.1",
          port: 5173,
          strictPort: true,
          proxy: {
            "/api": { target: backend, changeOrigin: true },
            "/static": { target: backend, changeOrigin: true },
            "/workbench": { target: backend, changeOrigin: true },
          },
        },
      }
    : {},
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
