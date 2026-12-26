import { createRequire } from "node:module";
import defaultService from "astro/assets/services/sharp";

// Use Astro's own Sharp binary; loading two libvips versions can break native builds.
const sharp = createRequire(import.meta.resolve("astro/assets/services/sharp"))("sharp");

const qualities = { low: 25, mid: 50, high: 80, max: 100 };

/**
 * Check build (NEWS_SKIP_IMAGES=1, `pnpm news:check`): every image variant is this 1x1 PNG, so a
 * machine with no image cache (a cloud session) builds in minutes, not hours. Pages, links, sizes
 * in the markup and file names are the same as in a real build; only the picture bytes differ, and
 * news:verify and news:seo-audit do not read them. astro.config.mjs gives such a build its own
 * cache folder and a marker cloudflare/deploy.sh refuses.
 */
export const SKIP_IMAGES = process.env.NEWS_SKIP_IMAGES === "1";
const PLACEHOLDER = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

/** Keep Astro's resizing and quality settings; spend less CPU on AVIF compression. */
export default {
  ...defaultService,
  async transform(input, options, config) {
    if (SKIP_IMAGES) return { data: PLACEHOLDER, format: options.format };
    if (options.format !== "avif" || (await sharp(input).metadata()).pages > 1) {
      return defaultService.transform(input, options, config);
    }
    // An unquantized PNG carries the existing rotate/resize/fit/background result losslessly.
    const resized = await defaultService.transform(input, { ...options, format: "png", quality: undefined }, config);
    const numeric = Number.parseInt(String(options.quality), 10);
    const quality = Number.isNaN(numeric) ? qualities[options.quality] : numeric;
    const data = await sharp(resized.data).avif({ quality, effort: 2 }).toBuffer();
    return { data, format: "avif" };
  },
};
