// Renders the demo catalog imagery: node scripts/renders/render.mjs [SKU ...]
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { renders, views } from "./catalog.mjs";

const only = process.argv.slice(2);
const { outputFiles } = await build({ entryPoints: ["scripts/renders/scene.js"], bundle: true, write: false, format: "iife", minify: true });
const out = "supabase/seed/images";
await mkdir(out, { recursive: true });
const jobs = [];
for (const [sku, [model, opts, custom]] of Object.entries(renders)) {
  if (only.length && !only.includes(sku)) continue;
  (custom ?? views).forEach((v, i) => jobs.push({ file: `${out}/${sku.toLowerCase()}-${i + 1}.webp`, model, opts, view: v, w: 1200, h: 900 }));
}
if (!only.length || only.includes("hero")) jobs.push({ file: "public/images/hero.webp", model: "heroScene", opts: {}, view: [4, 11, 1.2], w: 2200, h: 1240, extra: { transparent: true, shadow: 0.45, fov: 26 } });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all([0, 1, 2].map(async () => {
  const page = await browser.newPage();
  await page.setContent("<body></body>");
  await page.addScriptTag({ content: outputFiles[0].text });
  for (let j; (j = jobs.shift()); ) {
    const url = await page.evaluate((a) => window.renderModel(a.model, a.opts, a.view, a.w, a.h, a.extra), j);
    const img = sharp(Buffer.from(url.split(",")[1], "base64"));
    await (j.extra?.transparent ? img.trim({ threshold: 1 }) : img).webp({ quality: 84 }).toFile(j.file);
  }
}));
await browser.close();
