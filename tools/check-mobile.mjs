import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportDir = path.join(rootDir, "mobile-report");
const screenshotsDir = path.join(reportDir, "screenshots");

const VIEWPORTS = [
  { name: "android-360", width: 360, height: 640, isMobile: true },
  { name: "iphone-se-375", width: 375, height: 667, isMobile: true },
  { name: "iphone-14-390", width: 390, height: 844, isMobile: true },
  { name: "pixel-7-412", width: 412, height: 915, isMobile: true },
  { name: "iphone-max-430", width: 430, height: 932, isMobile: true },
  { name: "landscape-667", width: 667, height: 375, isMobile: true },
  { name: "tablet-768", width: 768, height: 1024, isMobile: true },
  { name: "tablet-land-1024", width: 1024, height: 768, isMobile: false },
];

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/gallery",
  "/documentation",
  "/membership",
  "/volunteer",
  "/supporters",
  "/donate",
  "/contact",
  "/login",
  "/register",
  "/admin/login",
  "/internship",
  "/verify/ARWS-CAD-2026-0001",
  "/nonexistent-404",
];

const THEMES = ["light", "dark"];

async function waitForUrl(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  await fs.mkdir(screenshotsDir, { recursive: true });
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const apiPort = process.env.MOBILE_CHECK_API_PORT || "5011";
  const webPort = process.env.MOBILE_CHECK_WEB_PORT || "5183";
  const baseUrl = `http://127.0.0.1:${webPort}`;

  const serverProc = spawn("node", ["src/index.js"], {
    cwd: path.join(rootDir, "server"),
    env: { ...process.env, PORT: apiPort, NODE_ENV: "development", RATE_LIMIT_MAX: "5000" },
    stdio: "pipe",
  });

  const clientProc = spawn(npm, ["run", "dev", "--", "--port", webPort, "--strictPort"], {
    cwd: path.join(rootDir, "client"),
    env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
    stdio: "pipe",
    shell: process.platform === "win32",
  });

  const cleanup = () => {
    try {
      if (process.platform === "win32") {
        if (serverProc.pid) spawn("taskkill", ["/pid", String(serverProc.pid), "/f", "/t"]);
        if (clientProc.pid) spawn("taskkill", ["/pid", String(clientProc.pid), "/f", "/t"]);
      } else {
        serverProc.kill("SIGTERM");
        clientProc.kill("SIGTERM");
      }
    } catch {}
  };
  process.on("exit", cleanup);

  let browser;
  try {
    await waitForUrl(`http://127.0.0.1:${apiPort}/api/health`, 30000);
    await waitForUrl(baseUrl, 25000);

    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
    });

    const failures = [];
    const routeSummary = new Map();

    const recordFailure = (f) => {
      failures.push(f);
      const cur = routeSummary.get(f.route) || { total: 0, issues: new Set() };
      cur.total += 1;
      cur.issues.add(f.issue);
      routeSummary.set(f.route, cur);
    };

    for (const vp of VIEWPORTS) {
      for (const theme of THEMES) {
        console.log(`[check:mobile] Auditing ${vp.name} (${vp.width}x${vp.height}) [${theme}]...`);
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          hasTouch: vp.isMobile,
          isMobile: vp.isMobile,
          deviceScaleFactor: vp.isMobile ? 2 : 1,
        });
        await context.addInitScript((mode) => {
          localStorage.setItem("agni_theme_rotation_idx", mode === "dark" ? "1" : "0");
          localStorage.setItem("agni_subtheme_mode", mode);
        }, theme);

        const page = await context.newPage();
        const consoleErrors = [];
        const failedRequests = [];
        let currentRoute = "";
        page.on("pageerror", (err) => consoleErrors.push(err.message));
        page.on("response", (res) => {
          const url = res.url();
          if (res.status() >= 400 && !url.includes("/api/auth/refresh") && !(currentRoute.startsWith("/verify/") && url.includes("/api/verify/"))) {
            failedRequests.push(`${res.status()} ${new URL(url).pathname}`);
          }
        });
        page.on("console", (msg) => {
          if (msg.type() === "error") {
            const text = msg.text();
            // Browser logs 401 when refreshSession() probes /api/auth/refresh without a cookie
            if (text.includes("status of 401 (Unauthorized)")) return;
            if (currentRoute.startsWith("/verify/") && text.includes("status of 404 (Not Found)")) return;
            consoleErrors.push(text);
          }
        });

        for (const route of PUBLIC_ROUTES) {
          currentRoute = route;
          consoleErrors.length = 0;
          failedRequests.length = 0;
          await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => {});
          await page.waitForSelector("main", { timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(200);

          const metrics = await page.evaluate((isPhone) => {
            const docEl = document.documentElement;
            const sw = docEl.scrollWidth;
            const cw = docEl.clientWidth;
            const vw = window.innerWidth;
            const vh = window.innerHeight;

            const vpMeta = document.querySelector('meta[name="viewport"]')?.getAttribute("content") || "";
            const zoomDisabled = /user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(vpMeta);

            const bodyStyle = getComputedStyle(document.body);
            const bodyFontSize = parseFloat(bodyStyle.fontSize) || 0;

            const smallInputs = [];
            const smallTargets = [];
            const smallTexts = [];
            const clippedTexts = [];

            if (isPhone) {
              for (const el of document.querySelectorAll("input, select, textarea")) {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                const fs = parseFloat(getComputedStyle(el).fontSize) || 0;
                if (fs < 16) {
                  smallInputs.push({ sel: el.tagName.toLowerCase() + (el.name ? `[name="${el.name}"]` : ""), val: `${fs}px` });
                }
              }

              for (const el of document.querySelectorAll('a, button, input[type="checkbox"], input[type="radio"], select, [role="button"]')) {
                if (el.closest("p") && el.tagName === "A") continue;
                const s = getComputedStyle(el);
                if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0") continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                if (r.width < 43.5 || r.height < 43.5) {
                  const label = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30);
                  smallTargets.push({
                    sel: `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}(${label})`,
                    val: `${Math.round(r.width)}x${Math.round(r.height)}`,
                  });
                }
              }

              for (const el of document.querySelectorAll("p, li, td, th, label, span, a, button")) {
                const s = getComputedStyle(el);
                if (s.display === "none" || s.visibility === "hidden") continue;
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) continue;
                if (!el.textContent || !el.textContent.trim()) continue;
                const fs = parseFloat(s.fontSize) || 0;
                if (fs < 12) {
                  smallTexts.push({ sel: el.tagName.toLowerCase(), val: `${fs}px` });
                }
              }
            }

            const header = document.querySelector("header");
            const headerRect = header ? header.getBoundingClientRect() : null;
            const headerTooTall = headerRect ? headerRect.height > vh * 0.25 : false;

            return {
              sw,
              cw,
              vw,
              vh,
              vpMissing: !vpMeta.includes("width=device-width"),
              zoomDisabled,
              bodyFontSize,
              smallInputs: smallInputs.slice(0, 5),
              smallTargets: smallTargets.slice(0, 8),
              smallTexts: smallTexts.slice(0, 5),
              clippedTexts: clippedTexts.slice(0, 5),
              headerHeight: headerRect ? Math.round(headerRect.height) : 0,
              headerTooTall,
            };
          }, vp.width <= 430);

          if (metrics.vpMissing || metrics.zoomDisabled) {
            recordFailure({ route, device: vp.name, theme, selector: 'meta[name="viewport"]', issue: "invalid-viewport-meta", value: `${metrics.vpMissing ? "missing" : "zoomDisabled"}` });
          }
          if (metrics.sw > metrics.cw) {
            recordFailure({ route, device: vp.name, theme, selector: "html", issue: "horizontal-overflow", value: `${metrics.sw} > ${metrics.cw}` });
          }
          if (vp.width <= 430 && metrics.bodyFontSize < 14) {
            recordFailure({ route, device: vp.name, theme, selector: "body", issue: "small-body-font", value: `${metrics.bodyFontSize}px` });
          }
          if (metrics.headerTooTall) {
            recordFailure({ route, device: vp.name, theme, selector: "header", issue: "sticky-header-over-25pct", value: `${metrics.headerHeight}px / ${metrics.vh}px` });
          }
          for (const t of metrics.smallInputs) {
            recordFailure({ route, device: vp.name, theme, selector: t.sel, issue: "input-font-under-16px", value: t.val });
          }
          for (const t of metrics.smallTargets) {
            recordFailure({ route, device: vp.name, theme, selector: t.sel, issue: "touch-target-under-44px", value: t.val });
          }
          for (const t of metrics.smallTexts) {
            recordFailure({ route, device: vp.name, theme, selector: t.sel, issue: "text-under-12px", value: t.val });
          }
          for (const err of consoleErrors) {
            recordFailure({ route, device: vp.name, theme, selector: "console", issue: "console-error", value: err.slice(0, 80) });
          }
          for (const reqErr of failedRequests) {
            recordFailure({ route, device: vp.name, theme, selector: "network", issue: "failed-request", value: reqErr });
          }

          if (vp.name === "iphone-14-390" && ["/", "/login", "/donate", "/register", "/contact"].includes(route)) {
            const safeRoute = route === "/" ? "home" : route.replace(/\W+/g, "-").replace(/^-|-$/g, "");
            await page.screenshot({ path: path.join(screenshotsDir, `${safeRoute}-${vp.name}-${theme}.png`) });
          }
        }

        await context.close();
      }
    }

    // Also test logged-in admin portal on 390x844 (light & dark)
    for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      await context.addInitScript((mode) => {
        localStorage.setItem("agni_theme_rotation_idx", mode === "dark" ? "1" : "0");
        localStorage.setItem("agni_subtheme_mode", mode);
      }, theme);
      const page = await context.newPage();
      await page.goto(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('input[name="username"]', { timeout: 5000 }).catch(() => {});
      await page.fill('input[name="username"]', "demo.admin").catch(() => {});
      await page.fill('input[name="password"]', process.env.SEED_ADMIN_PASSWORD || "DemoAdmin2026!").catch(() => {});
      await page.click('button[type="submit"]').catch(() => {});
      await page.waitForTimeout(1500);
      await page.goto(`${baseUrl}/admin`, { waitUntil: "domcontentloaded" }).catch(() => {});
      await page.waitForTimeout(500);
      const adminOverflow = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      if (adminOverflow.sw > adminOverflow.cw) {
        recordFailure({ route: "/admin", device: "iphone-14-390", theme, selector: "html", issue: "horizontal-overflow", value: `${adminOverflow.sw} > ${adminOverflow.cw}` });
      }
      await page.screenshot({ path: path.join(screenshotsDir, `admin-iphone-14-390-${theme}.png`) });
      await context.close();
    }

    // Write mobile-report/report.md
    const lines = [
      "# Mobile Optimization Report",
      "",
      `Generated: ${new Date().toISOString()}`,
      `Total failures: **${failures.length}**`,
      "",
      "## Summary by Route",
      "",
      "| Route | Failures | Issue Types |",
      "| --- | ---: | --- |",
    ];
    for (const r of [...PUBLIC_ROUTES, "/admin"]) {
      const s = routeSummary.get(r);
      lines.push(`| \`${r}\` | ${s ? s.total : 0} | ${s ? [...s.issues].join(", ") : "None"} |`);
    }
    lines.push("", "## Failures (Top 100)", "", "| Route | Device | Theme | Selector | Issue | Measured |", "| --- | --- | --- | --- | --- | --- |");
    for (const f of failures.slice(0, 100)) {
      lines.push(`| \`${f.route}\` | ${f.device} | ${f.theme} | \`${f.selector.replace(/\|/g, "\\|")}\` | ${f.issue} | ${f.value} |`);
    }
    await fs.writeFile(path.join(reportDir, "report.md"), lines.join("\n"), "utf8");

    console.log(`check:mobile complete. Total failures: ${failures.length}`);
    for (const f of failures.slice(0, 20)) {
      console.log(`  FAIL [${f.device} ${f.theme}] ${f.route} | ${f.issue} | ${f.selector} | ${f.value}`);
    }
    if (failures.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
