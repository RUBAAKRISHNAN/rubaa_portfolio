#!/usr/bin/env node
/**
 * Browser smoke test against a running server (default http://localhost:3000).
 *
 *   npm run build && npm start          # in one terminal
 *   npm run test:e2e                     # in another
 *
 * Uses playwright-core with the locally installed Chrome/Edge (no browser
 * download). Set BASE_URL, CHROME_PATH or SCREENSHOT_DIR to override.
 */
import { existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SHOTS = process.env.SCREENSHOT_DIR ?? path.join(tmpdir(), "portfolio-smoke");
mkdirSync(SHOTS, { recursive: true });

const browserPaths = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const executablePath = browserPaths.find((p) => existsSync(p));
if (!executablePath) {
  console.error("No Chrome/Edge found. Set CHROME_PATH.");
  process.exit(1);
}

let failures = 0;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const bad = (msg) => {
  failures++;
  console.log(`  ✗ ${msg}`);
};
const check = (cond, msg) => (cond ? ok(msg) : bad(msg));

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
});

const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812, isMobile: true, hasTouch: true },
  { name: "tablet", width: 768, height: 1024, isMobile: true, hasTouch: true },
  { name: "laptop", width: 1366, height: 768 },
  { name: "desktop", width: 1920, height: 1080 },
];

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.7;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
}

try {
  // ---------------------------------------------------------------- layouts
  for (const vp of VIEWPORTS) {
    console.log(`\n[${vp.name} ${vp.width}x${vp.height}]`);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));

    const res = await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    check(res?.status() === 200, "home responds 200");
    check((await page.locator("h1").count()) === 1, "exactly one <h1>");
    await page.waitForTimeout(2500); // entrance animation + idle-loaded 3D
    await page.screenshot({ path: path.join(SHOTS, `${vp.name}-hero.png`) });

    const invisibleLetters = await page.evaluate(
      () => [...document.querySelectorAll(".hero-letter")].filter((el) => {
        const cs = getComputedStyle(el);
        return cs.color === "rgba(0, 0, 0, 0)" || cs.color === "transparent" || cs.opacity === "0";
      }).length,
    );
    check(invisibleLetters === 0 && (await page.locator(".hero-letter").count()) > 5, `hero name letters are visible (${invisibleLetters} invisible)`);

    // Each word of the name must sit on a single line (letters share one top offset per word).
    const brokenWords = await page.evaluate(() =>
      [...document.querySelectorAll("h1 .whitespace-nowrap")].filter((w) => new Set([...w.querySelectorAll(".hero-letter")].map((l) => Math.round(l.getBoundingClientRect().top / 10))).size > 1).length,
    );
    check(brokenWords === 0, `hero name words do not break mid-word (${brokenWords})`);

    // The scene is deferred to browser idle time and lazy-loaded, so give it a moment.
    await page.locator("#home canvas").first().waitFor({ state: "attached", timeout: 10_000 }).catch(() => {});
    const canvas = await page.locator("#home canvas").count();
    check(canvas >= 1, `WebGL hero canvas mounted (${canvas})`);

    await scrollThrough(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(overflow <= 0, `no horizontal overflow (${overflow}px)`);

    const hidden = await page.evaluate(
      () => [...document.querySelectorAll("[data-reveal]")].filter((el) => getComputedStyle(el).opacity === "0").length,
    );
    check(hidden === 0, `all reveal elements visible after scrolling (${hidden} hidden)`);

    // Screenshots are artefacts for review, not checks: a slow capture (WebGL in
    // software rendering) must not abort the run.
    await page
      .screenshot({ path: path.join(SHOTS, `${vp.name}-full.png`), fullPage: true, timeout: 90_000 })
      .catch(() => console.log(`  (full-page screenshot for ${vp.name} skipped: capture timed out)`));
    if (vp.name === "laptop" || vp.name === "mobile") {
      for (const id of ["about", "skills", "projects", "contact"]) {
        const el = page.locator(`#${id}`);
        if (await el.count()) await el.screenshot({ path: path.join(SHOTS, `${vp.name}-section-${id}.png`) });
      }
    }
    check(errors.length === 0, `no console errors${errors.length ? `: ${errors.slice(0, 3).join(" | ")}` : ""}`);
    await ctx.close();
  }

  // ------------------------------------------------------------ interactions
  console.log("\n[interactions]");
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

    // Skip link is the first focusable element
    await page.keyboard.press("Tab");
    check((await page.evaluate(() => document.activeElement?.textContent?.trim())) === "Skip to content", "first Tab focuses the skip link");

    // Projects journey: steps in order, nodes light up and the line fills on scroll
    const titles = await page.locator("#projects li[data-step] h3").allInnerTexts();
    check(
      titles.length === 5 && /ShieldLint/.test(titles[0]) && /WebSec Kit/.test(titles[1]) && /EduTrack/.test(titles[2]) && /RAM Guardian/.test(titles[3]) && /Brain MRI/.test(titles[4]),
      `projects journey lists the 5 projects in order (${titles.map((t) => t.split(" ")[0]).join(" → ")})`,
    );
    const fillBefore = await page.evaluate(() => document.querySelector("#projects ol")?.previousElementSibling?.firstElementChild?.getBoundingClientRect().height ?? -1);
    const activeIndexes = () =>
      page.locator("#projects li[data-step]").evaluateAll((els) => els.map((el, i) => (el.hasAttribute("data-active") ? i : -1)).filter((i) => i >= 0));
    const steps = page.locator("#projects li[data-step]");
    const atStep = async (i) => {
      await steps.nth(i).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3));
      await page.waitForTimeout(900);
      return activeIndexes();
    };
    const first = await atStep(0);
    const second = await atStep(1);
    const last = await atStep(4);
    const fillAfter = await page.evaluate(() => document.querySelector("#projects ol")?.previousElementSibling?.firstElementChild?.getBoundingClientRect().height ?? -1);
    check(
      String(first) === "0" && String(second) === "1" && String(last) === "4",
      `only the current journey step glows (step1 → [${first}], step2 → [${second}], step5 → [${last}])`,
    );
    check(fillAfter > fillBefore, `journey line fills on scroll (${Math.round(fillBefore)} → ${Math.round(fillAfter)}px)`);
    const links = await page.locator("#projects a[target=_blank]").evaluateAll((as) => as.map((a) => a.href));
    check(
      links.includes("https://github.com/RUBAAKRISHNAN/shieldlint") && links.includes("https://getshieldlint.vercel.app/") && links.includes("https://github.com/RUBAAKRISHNAN/websec-kit") && links.includes("https://www.npmjs.com/package/websec-kit") && links.includes("https://github.com/RUBAAKRISHNAN/ram-guardian"),
      `project cards link to verified repos / sites (${links.length} links)`,
    );

    // Nav anchor scrolls to section
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Contact" }).click();
    await page.waitForTimeout(1800);
    const contactTop = await page.evaluate(() => document.getElementById("contact").getBoundingClientRect().top);
    check(Math.abs(contactTop) < 160, `nav link smooth-scrolls to #contact (top=${Math.round(contactTop)})`);

    // Contact form: client validation
    await page.getByRole("button", { name: "Send message" }).click();
    check((await page.locator(".field-error").count()) >= 3, "empty submit shows inline validation errors");

    // Contact form: valid submission (no email/db configured → honest error)
    await page.fill("#contact-name", "Smoke Test");
    await page.fill("#contact-email", "smoke@example.com");
    await page.fill("#contact-subject", "Testing");
    await page.fill("#contact-message", "This is an automated smoke test message.");
    await page.waitForTimeout(2700);
    const [resp] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith("/api/contact")),
      page.getByRole("button", { name: "Send message" }).click(),
    ]);
    await page.locator("#contact-status p").waitFor({ timeout: 5000 }).catch(() => {});
    const statusText = await page.locator("#contact-status").innerText();
    if (resp.status() === 200) {
      check(/delivered|saved/i.test(statusText), `contact form success state shown (${resp.status()})`);
    } else {
      check(statusText.length > 0 && !/delivered/i.test(statusText), `contact form shows honest error when not configured (${resp.status()}: "${statusText.slice(0, 70)}…")`);
    }

    // Project detail page
    await page.goto(`${BASE}/projects/ram-guardian`, { waitUntil: "networkidle" });
    check((await page.locator("h1").innerText()).includes("RAM Guardian"), "project detail page renders");
    check(
      (await page.getByRole("link", { name: /Source code/ }).getAttribute("href")) === "https://github.com/RUBAAKRISHNAN/ram-guardian" &&
        (await page.getByRole("link", { name: /Live site|npm package/ }).count()) === 0,
      "detail page links the verified repo and no invented live site",
    );
    check((await page.locator("img[alt*='RAM Guardian']").count()) >= 3, "real screenshots render on the detail page");
    await page.screenshot({ path: path.join(SHOTS, "project-detail.png") });
    await ctx.close();
  }

  // ----------------------------------------------------------- mobile menu
  console.log("\n[mobile menu]");
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Open menu" }).tap();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS, "mobile-menu.png") });
    await page.locator("#mobile-menu").getByRole("link", { name: "Projects" }).tap();
    await page.waitForTimeout(1500);
    const menuHidden = await page.locator("#mobile-menu").evaluate((el) => el.getAttribute("aria-hidden") === "true");
    const top = await page.evaluate(() => document.getElementById("projects").getBoundingClientRect().top);
    check(menuHidden && Math.abs(top) < 160, `menu closes and navigates to #projects (top=${Math.round(top)})`);
    await ctx.close();
  }

  // ------------------------------------------------------- reduced motion
  console.log("\n[reduced motion]");
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
    const motionClass = await page.evaluate(() => document.documentElement.classList.contains("motion-ok"));
    const heroOpacity = await page.evaluate(() => getComputedStyle(document.querySelector(".hero-intro")).opacity);
    check(!motionClass && heroOpacity === "1", "content is fully visible with prefers-reduced-motion");
    await ctx.close();
  }

  // ---------------------------------------------------------- HTTP checks
  console.log("\n[http]");
  const get = (p, init) => fetch(`${BASE}${p}`, { redirect: "manual", ...init });
  check((await get("/does-not-exist")).status === 404, "unknown route returns 404");
  const robots = await (await get("/robots.txt")).text();
  check(robots.includes("Disallow: /admin") && robots.includes("Sitemap:"), "robots.txt disallows /admin and links sitemap");
  const sitemap = await (await get("/sitemap.xml")).text();
  check((sitemap.match(/<loc>/g) ?? []).length === 6, "sitemap lists home + 5 projects");
  check((await get("/opengraph-image")).headers.get("content-type")?.includes("image/png"), "Open Graph image renders");
  const resume = await get("/api/resume");
  const resumeLoc = resume.headers.get("location") ?? "";
  check(resume.status === 307 && resumeLoc.length > 0, `resume endpoint redirects (${resume.status} → ${resumeLoc})`);
  if (resumeLoc.startsWith(BASE) || resumeLoc.startsWith("/")) {
    const pdf = await fetch(new URL(resumeLoc, BASE));
    check(pdf.ok && pdf.headers.get("content-type")?.includes("application/pdf"), "bundled resume PDF is served");
  }
  const admin = await get("/admin");
  check([200, 307].includes(admin.status), `admin is gated (${admin.status})`);
  const headers = (await get("/")).headers;
  check(headers.get("x-frame-options") === "DENY" && headers.get("x-content-type-options") === "nosniff", "security headers present");

  const post = (body, origin = BASE) =>
    get("/api/contact", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });
  const msg = { name: "Bot", email: "bot@example.com", subject: "Hi", message: "Buy cheap things now please." };
  check((await post({ ...msg, website: "http://spam" })).status === 400, "honeypot submission rejected");
  check((await post({ ...msg, startedAt: Date.now() })).status === 400, "instant submission rejected (timing trap)");
  check((await post(msg, "https://evil.example")).status === 403, "cross-origin submission rejected");
  check((await post({ ...msg, email: "x" })).status === 422, "invalid payload returns 422 with field errors");
} finally {
  await browser.close();
}

console.log(`\nScreenshots: ${SHOTS}`);
console.log(failures ? `\n${failures} check(s) FAILED` : "\nALL SMOKE CHECKS PASSED");
process.exit(failures ? 1 : 0);
