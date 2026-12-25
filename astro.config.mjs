import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import vue from "@astrojs/vue";
import playformCompress from "@playform/compress";
import tailwindcss from "@tailwindcss/vite";
import expressiveCode from "astro-expressive-code";
import { defineConfig } from "astro/config";
import path from "path";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import { fileURLToPath } from "url";

import { VitePWA } from "vite-plugin-pwa";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  site: "https://meysam.io",
  server: {
    port: 3000,
  },
  integrations: [
    sitemap(),
    expressiveCode({
      frames: {
        removeCommentsWhenCopyingTerminalFrames: false,
      },
    }),
    mdx(),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: function isCustomElement(tag) {
            return tag === "altcha-widget";
          },
        },
      },
    }),
    {
      name: "pagefind-integration",
      hooks: {
        "astro:build:done": async function buildDone({ dir }) {
          var { execSync } = await import("child_process");

          // Check if bun is available, otherwise use npx
          let packageRunner = "npx";
          try {
            execSync("which bun", { stdio: "ignore" });
            packageRunner = "bunx";
          } catch {
            // bun not available, use npx
          }

          execSync(
            `${packageRunner} pagefind --site ${dir.pathname} --glob '**/blog/**/*.html'`,
            {
              stdio: "inherit",
            },
          );
        },
      },
    },
    // csso deletes the range-syntax media queries Vite 8 writes
    // (`width<=768px`): the build stays green and the site loses its breakpoints.
    playformCompress({ CSS: false }),
  ],
  markdown: {
    processor: unified({
      rehypePlugins: [rehypeSlug, rehypeAutolinkHeadings],
    }),
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  image: {
    service: {
      entrypoint: "astro/assets/services/sharp",
    },
    remotePatterns: [{ protocol: "https" }],
  },
  build: {
    inlineStylesheets: "auto",
    minify: true,
    assets: "_astro",
  },
  compressHTML: true,
  vite: {
    plugins: [tailwindcss(), VitePWA()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      external: ["/pagefind/pagefind.js"],
      minify: "esbuild",
      // Astro 7 minifies CSS for the newest browsers only. That drops
      // -webkit-backdrop-filter, which Safari before 18 needs for the blurred
      // header, and it writes media and container queries in range syntax,
      // (width <= 768px), which Safari before 16.4 ignores. esbuild lowers only
      // what a target lacks, so name the newest Safari without range queries.
      cssMinify: "esbuild",
      cssTarget: [
        "chrome111",
        "edge111",
        "firefox114",
        "safari16.2",
        "ios16.2",
      ],
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          manualChunks: function manualChunks(id) {
            if (id.includes("node_modules")) {
              return "vendor";
            }
          },
        },
      },
      chunkSizeWarningLimit: 1000,
      assetsInlineLimit: 4096,
    },
  },
});
