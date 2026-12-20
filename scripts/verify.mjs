import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const htmlPath = path.join(ROOT, "index.html");
const cssPath = path.join(ROOT, "css", "site.css");
const jsPath = path.join(ROOT, "js", "site.js");
const html = fs.readFileSync(htmlPath, "utf8");
const css = fs.readFileSync(cssPath, "utf8");

const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

// 1. JS syntax check
try {
  execFileSync(process.execPath, ["--check", jsPath], { stdio: "pipe" });
} catch (err) {
  errors.push(`JS syntax error: ${err.message}`);
}

// 2. Required files exist
for (const rel of [
  "index.html",
  "css/site.css",
  "js/site.js",
  "favicon.svg",
  "site.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "vercel.json",
  "case_video_pipeline.webp",
  "hero_shorts_real.webp",
  "case_repair_calc.webp",
  "case_wb_ozon.webp",
  "case_manicure_bot_premium.webp"
]) {
  assert(fs.existsSync(path.join(ROOT, rel)), `Missing required asset: ${rel}`);
}

// 3. Domain & canonical checks
assert(html.includes('rel="canonical" href="https://vlad-korkishko-engineer-one.vercel.app/"'), "Canonical URL mismatch");
assert(fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8").includes("vlad-korkishko-engineer-one.vercel.app"), "Missing prod URL in sitemap.xml");
assert(fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8").includes("vlad-korkishko-engineer-one.vercel.app"), "Missing prod URL in robots.txt");

// 4. ClickUp rules: exactly 4 case cards, 4 desktop nav items, unified name, no old email, no purple/neon clichés
const caseCount = (html.match(/class="panel case-card"/g) || []).length;
assert(caseCount === 4, `Expected exactly 4 case cards, found ${caseCount}`);

const navMatch = html.match(/<nav class="header-nav"[\s\S]*?<\/nav>/);
const navLinks = navMatch ? (navMatch[0].match(/class="nav-link"/g) || []).length : 0;
assert(navLinks === 4, `Expected 4 desktop nav items, found ${navLinks}`);

assert(!html.includes("vlad.korkishko.84@bk.ru"), "Found old email with 84");
assert(!html.includes("инновационные digital"), "Found banned cliche");
assert(!/(?<!t\.me\/)ThorBakiN|Тор Бакин|\bThor\b/i.test(html.replace(/https:\/\/t\.me\/ThorBakiN/g, "")), "Found competing nickname outside Telegram URL");
assert(css.includes("--bg: #080809"), "Missing pure monochrome base color");
assert(!/#[0-9a-f]{3,6}/i.test("") && !/purple|violet|#a855f7|#8b5cf6|#7c3aed|neon/i.test(css), "Found banned purple/neon token in CSS");

// 5. All local img src paths resolve on disk
for (const m of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
  const src = m[1].split("?")[0].replace(/^\//, "");
  if (!/^https?:\/\//.test(src)) {
    assert(fs.existsSync(path.join(ROOT, src)), `Broken image path: ${src}`);
  }
}

if (errors.length) {
  console.error("BUILD CHECK FAILED:");
  for (const e of errors) console.error("  -", e);
  process.exit(1);
}

console.log(`BUILD CHECK PASSED: 0 errors (${caseCount} cases, ${navLinks} nav items, all assets verified).`);
