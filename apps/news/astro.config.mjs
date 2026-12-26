import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { rehypeMidArticleAd } from "./src/lib/ad-units.mjs";
import { rehypePuzzleBoards } from "./src/lib/puzzle-boards.mjs";
import { rehypeConnectionsReveal } from "./src/lib/connections-reveal.mjs";
import { rehypeTableScroll } from "./src/lib/table-scroll.mjs";
import { minifyHtmlDir } from "./src/lib/minify-html.mjs";
import { stampPdfs } from "./src/lib/pdf-meta.mjs";
import { buildSearchIndex } from "./src/lib/search-index.mjs";

/** A check build writes placeholder pictures (src/lib/image-service.mjs). */
const SKIP_IMAGES = process.env.NEWS_SKIP_IMAGES === "1";

/** When this build started. The news sitemap's 48-hour window is cut at about this moment, so the
 *  audit measures "stories due" against it, not against its own (later) clock (09-NEWS-SITEMAP). */
const BUILD_STARTED = new Date().toISOString();

/** Astro leaves content-layer/server chunks in an outDir outside the project; none of it is public.
 *  Also moves latest.json (calendar-site data) to dist/news-data/ and copies home.json there. */
const cleanBuildLeftovers = {
  name: "clean-build-leftovers",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const out = fileURLToPath(dir);
      // latest.json is build data for the calendar generator, not a public file.
      const data = path.join(out, "..", "news-data");
      await mkdir(data, { recursive: true });
      await rename(path.join(out, "latest.json"), path.join(data, "latest.json")).catch(() => {});
      // home.json stays public (the calendar home page refreshes from it); the generator reads a copy.
      await copyFile(path.join(out, "home.json"), path.join(data, "home.json")).catch(() => {});
      await writeFile(path.join(data, "build-started"), `${BUILD_STARTED}\n`);
      // A check build with scheduled stories (NEWS_INCLUDE_FUTURE, src/lib/articles.ts) must never
      // go live; cloudflare/deploy.sh refuses a build that carries this file.
      if (process.env.NEWS_INCLUDE_FUTURE === "1") await writeFile(path.join(data, "includes-future"), "scheduled stories included; never deploy\n");
      else await rm(path.join(data, "includes-future"), { force: true });
      // Same for a check build without real pictures (NEWS_SKIP_IMAGES, src/lib/image-service.mjs).
      if (SKIP_IMAGES) await writeFile(path.join(data, "images-skipped"), "placeholder images; never deploy\n");
      else await rm(path.join(data, "images-skipped"), { force: true });
      for (const f of await readdir(out)) {
        if (f.endsWith(".mjs") || f === "chunks" || f === "collections") {
          await rm(path.join(out, f), { recursive: true, force: true });
        }
      }
      await pruneUnusedImages(out);
    },
  },
};

/**
 * Astro copies every hero's original file into _astro and keeps a few variants no page links
 * (about 1 MB a story). An image in _astro that no page, feed, sitemap, JSON or stylesheet names
 * is never requested, so it is removed here instead of being synced to the server on every publish.
 */
async function pruneUnusedImages(out) {
  const assets = path.join(out, "_astro");
  const images = (await readdir(assets)).filter((f) => /\.(avif|webp|png|jpe?g|gif)$/i.test(f));
  // One pass collects every image file name the text mentions. Searching the whole text once per
  // image (20,000 x 150 MB) took four minutes of every build.
  const named = new Set();
  for (const f of await readdir(out, { recursive: true })) {
    if (!/\.(html|xml|xsl|json|css|js|txt|webmanifest)$/i.test(f)) continue;
    for (const m of (await readFile(path.join(out, f), "utf8")).matchAll(/[\w.-]+\.(?:avif|webp|png|jpe?g|gif)/gi)) named.add(m[0]);
  }
  let removed = 0;
  for (const f of images) {
    if (!named.has(f)) { await rm(path.join(assets, f)); removed++; }
  }
  if (removed) console.log(`[news] removed ${removed} unused image file(s) from _astro`);
}

/**
 * Fresh Calendars News — static Google News section served at /news/.
 * Output goes to dist/news (outside dist/site, which the calendar generator wipes)
 * and is deployed on its own to public_html/news/. See docs/NEWS-ROADMAP.md.
 */
/** "/news/downloads/<path>" -> first 16 hex digits of the file's SHA-256, for every file under dir. */
async function downloadVersions(dir) {
  const out = {};
  const walk = async (d) => {
    for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else out[`/news/downloads/${path.relative(dir, p).split(path.sep).join("/")}`] = createHash("sha256").update(await readFile(p)).digest("hex").slice(0, 16);
    }
  };
  await walk(dir);
  return out;
}

/** Printable PDFs: document properties, top link and the nginx canonical map (src/lib/pdf-meta.mjs). */
const stampPrintables = {
  name: "stamp-printables",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const out = fileURLToPath(dir), json = path.join(out, "pdf-map.json");
      const data = path.join(out, "..", "news-data");
      await mkdir(data, { recursive: true });
      const n = await stampPdfs(out, JSON.parse(await readFile(json, "utf8")), path.join(data, "pdf-canonical.map"));
      await rm(json);
      logger.info(`stamped ${n} printable PDFs`);
      // Content hash of every printable, after stamping: the Worker's edge cache keys on it, so a
      // regenerated file gets a new cache entry on the deploy that ships it (cloudflare/worker.js).
      const files = await downloadVersions(path.join(out, "downloads"));
      await writeFile(path.join(data, "download-versions.json"), JSON.stringify(files));
      logger.info(`hashed ${Object.keys(files).length} printable files`);
    },
  },
};

/** Squeezes the whitespace compressHTML cannot reach (see src/lib/minify-html.mjs). */
const minifyHtml = {
  name: "minify-html",
  hooks: {
    "astro:build:done": async ({ dir, logger }) => {
      const [n, before, after] = await minifyHtmlDir(fileURLToPath(dir));
      logger.info(`minified ${n} HTML files: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
    },
  },
};

/** Full-text story search for the header search, written to /news/pagefind/ (src/lib/search-index.mjs). */
const searchIndex = {
  name: "search-index",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      await buildSearchIndex(fileURLToPath(dir));
    },
  },
};

export default defineConfig({
  site: process.env.NEWS_SITE_ORIGIN ?? "https://freshcalendars.com",
  base: "/news",
  trailingSlash: "always",
  output: "static",
  image: { service: { entrypoint: "./src/lib/image-service.mjs" } },
  outDir: "../../dist/news",
  // Astro keeps every transformed image in the cache folder and reuses it. A check build's
  // placeholders get their own folder, so a real build never picks one up.
  ...(SKIP_IMAGES ? { cacheDir: "./node_modules/.astro-check" } : {}),
  compressHTML: true,
  build: {
    format: "directory",
    // Everything in _astro is an image. CI builds with NEWS_ASSETS_PREFIX=https://cdn.freshcalendars.com/news
    // so pages load them from R2 (scripts/cf/) and the Workers deploy carries only pages; local
    // builds leave it unset so news:serve shows images a new story has not uploaded yet.
    ...(process.env.NEWS_ASSETS_PREFIX ? { assetsPrefix: process.env.NEWS_ASSETS_PREFIX } : {}),
    inlineStylesheets: "always",
    assets: "_astro",
  },
  integrations: [cleanBuildLeftovers, stampPrintables, minifyHtml, searchIndex],
  // Our rehype plugins (puzzle boards, table scroll, mid-article ad) need the unified pipeline;
  // Astro 7's default Markdown processor (Sätteri) does not run rehype plugins.
  markdown: { processor: unified({ rehypePlugins: [rehypePuzzleBoards, rehypeConnectionsReveal, rehypeTableScroll, rehypeMidArticleAd] }) },
  devToolbar: { enabled: false },
  vite: {
    server: { port: 4322 },
  },
});
