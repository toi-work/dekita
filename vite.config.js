import { defineConfig } from "vite";
import { pages } from "./frontend/router/pages.js";
import vue from "@vitejs/plugin-vue";

export default defineConfig(({ command, isPreview }) => ({
  plugins: [
    vue(),
    {
      name: "pages-route-entries",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        // GitHub Pages serves each route directly from its directory.
        for (const { path } of pages) {
          if (path === "/") continue;
          this.emitFile({
            type: "asset",
            fileName: path.slice(1) + "index.html",
            source: bundle["index.html"].source,
          });
        }
      },
    },
    {
      name: "production-csp",
      apply: "build",
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            injectTo: "head-prepend",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content:
                "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'",
            },
          },
        ];
      },
    },
  ],
  base: command === "build" || isPreview ? "/dekita/" : "/",
  server: { host: "127.0.0.1", port: 8080, strictPort: true },
}));
