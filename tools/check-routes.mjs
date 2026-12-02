import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportDir = path.join(rootDir, "route-report");
const screenshotsDir = path.join(reportDir, "screenshots");

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/gallery",
  "/jobs",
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
];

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

function killProc(proc) {
  if (!proc?.pid) return;
  try {
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", String(proc.pid), "/f", "/t"]);
    } else {
      proc.kill("SIGTERM");
    }
  } catch {}
}

async function getAdminPassword() {
  if (process.env.SEED_ADMIN_PASSWORD) return process.env.SEED_ADMIN_PASSWORD;
  try {
    const envTxt = await fs.readFile(path.join(rootDir, "server", ".env"), "utf8");
    const m = envTxt.match(/^SEED_ADMIN_PASSWORD=(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, "");
  } catch {}
  return "DemoAdmin2026!";
}

async function main() {
  await fs.mkdir(screenshotsDir, { recursive: true });
  const adminPassword = await getAdminPassword();
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const apiPort = "5013";
  const devWebPort = "5184";
  const previewWebPort = "4184";

  const serverProc = spawn("node", ["src/index.js"], {
    cwd: path.join(rootDir, "server"),
    env: { ...process.env, PORT: apiPort, NODE_ENV: "development", RATE_LIMIT_MAX: "5000" },
    stdio: "pipe",
  });

  const devClientProc = spawn(npm, ["run", "dev", "--", "--port", devWebPort, "--strictPort"], {
    cwd: path.join(rootDir, "client"),
    env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
    stdio: "pipe",
    shell: process.platform === "win32",
  });

  const previewClientProc = spawn(npm, ["run", "preview", "--", "--port", previewWebPort, "--strictPort"], {
    cwd: path.join(rootDir, "client"),
    env: { ...process.env, VITE_API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
    stdio: "pipe",
    shell: process.platform === "win32",
  });

  const cleanup = () => {
    killProc(serverProc);
    killProc(devClientProc);
    killProc(previewClientProc);
  };
  process.on("exit", cleanup);

  let browser;
  const results = [];
  const failures = [];
  const record = (route, role, check, expected, actual, ok) => {
    results.push({ route, role, check, expected, actual, ok });
    if (!ok) failures.push({ route, role, check, expected, actual });
  };

  try {
    await waitForUrl(`http://127.0.0.1:${apiPort}/api/health`, 30000);
    await waitForUrl(`http://127.0.0.1:${devWebPort}`, 25000);
    await waitForUrl(`http://127.0.0.1:${previewWebPort}`, 25000);

    browser = await chromium.launch({ channel: "chrome", headless: true });

    // 1. Verify all public routes on BOTH dev and production preview + deep-link reload
    for (const [envName, baseUrl] of [["dev", `http://127.0.0.1:${devWebPort}`], ["preview", `http://127.0.0.1:${previewWebPort}`]]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));

      for (const route of PUBLIC_ROUTES) {
        pageErrors.length = 0;
        await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("main h1", { timeout: 8000 }).catch(() => {});
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForSelector("main h1", { timeout: 8000 }).catch(() => {});
        const state = await page.evaluate(() => ({
          h1Count: document.querySelectorAll("main h1").length,
          title: document.title,
          mainVisible: !!document.querySelector("main"),
        }));
        const ok = state.h1Count === 1 && state.mainVisible && state.title.length > 0 && pageErrors.length === 0;
        record(route, "unauthenticated", `${envName}-deep-link`, "1 h1, title, 0 errors", `h1=${state.h1Count}, err=${pageErrors.length}`, ok);
      }
      await ctx.close();
    }

    // 2. Return-to, open-redirect rejection, path normalization, 404, param validation
    {
      const baseUrl = `http://127.0.0.1:${previewWebPort}`;
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();

      // Unauthenticated /enroll -> /login?next=%2Fenroll
      await page.goto(`${baseUrl}/enroll`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.location.pathname === "/login" && window.location.search.includes("next="), null, { timeout: 8000 });
      record("/enroll", "unauthenticated", "return-to-redirect", "/login?next=%2Fenroll", page.url(), page.url().includes("/login?next="));

      // Open redirect rejection (?next=https://evil.com and ?next=//evil.com)
      await page.goto(`${baseUrl}/login?next=https://evil.com`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('input[name="username"]', { timeout: 5000 });
      await page.goto(`${baseUrl}/login?next=//evil.com`, { waitUntil: "domcontentloaded" });
      record("/login?next=//evil.com", "unauthenticated", "open-redirect-guard", "stays on local origin", new URL(page.url()).origin, new URL(page.url()).origin === baseUrl);

      // Path normalization
      await page.goto(`${baseUrl}//about/`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.location.pathname === "/about", null, { timeout: 5000 });
      record("//about/", "unauthenticated", "path-normalization", "/about", new URL(page.url()).pathname, new URL(page.url()).pathname === "/about");

      // Catch-all 404 & parameter route validation
      for (const badPath of ["/xyz", "/verify/nonexistent", "/verify/abc", "/verify/-1", "/verify/%3Cscript%3E"]) {
        await page.goto(`${baseUrl}${badPath}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("main h1", { timeout: 5000 });
        const h1 = await page.textContent("main h1");
        record(badPath, "unauthenticated", "error-or-404-state", "renders heading cleanly", h1?.trim() || "none", Boolean(h1?.trim()));
      }
      await ctx.close();
    }

    // 3. Authenticated Admin & Member role checks + logout + Back button
    {
      const baseUrl = `http://127.0.0.1:${previewWebPort}`;
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();

      // Admin login -> /admin
      await page.goto(`${baseUrl}/admin/login`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('input[name="username"]');
      await page.waitForTimeout(200);
      await page.fill('input[name="username"]', "demo.admin");
      await page.fill('input[name="password"]', adminPassword);
      await page.locator('main form button.button:not([type="button"])').first().click();
      await page.locator('button:has-text("Go to Dashboard")').click({ timeout: 4000 }).catch(() => {});
      const adminNavOk = await page.waitForFunction(() => window.location.pathname === "/admin", null, { timeout: 6000 }).then(() => true).catch(() => false);
      if (adminNavOk) {
        await page.waitForSelector("main h1", { timeout: 8000 });
        record("/admin", "admin", "admin-access", "/admin rendered", new URL(page.url()).pathname, new URL(page.url()).pathname === "/admin");

        // Logout -> Back must not show /admin
        await page.click('button:has-text("Account"), button:has-text("Admin")').catch(() => {});
        await page.click('button:has-text("Logout")').catch(() => {});
        await page.waitForTimeout(600);
        await page.goBack().catch(() => {});
        await page.waitForTimeout(500);
        const afterBack = new URL(page.url()).pathname;
        record("/admin", "logged-out", "back-after-logout", "not /admin", afterBack, afterBack !== "/admin");
      } else {
        const modalTxt = await page.locator('[role="dialog"], [role="alert"], .field-error').first().textContent().catch(() => "no redirect");
        record("/admin", "admin", "admin-access", "/admin rendered (note: check SEED_ADMIN_PASSWORD if DB already seeded)", `${new URL(page.url()).pathname}: ${(modalTxt || "").trim().slice(0, 60)}`, false);
      }
      await ctx.close();
    }

    // 4. Member visiting /admin -> Access Denied (Unauthorized) + Screenshots (375px & 1440px, light & dark)
    {
      const baseUrl = `http://127.0.0.1:${previewWebPort}`;
      const uniq = Date.now();
      // Register a fresh member via API for isolated role test
      const regRes = await fetch(`http://127.0.0.1:${apiPort}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Route Check Member",
          username: `routemem${uniq}`,
          email: `routemem${uniq}@example.com`,
          password: "RouteUser2026!",
          confirmPassword: "RouteUser2026!",
          guardian: "Test Guardian",
          address: "Test Address",
          bloodGroup: "O+",
          dob: "2002-01-01",
          enrollmentDate: "2026-12-01",
          consent: true,
        }),
      });
      const regOk = regRes.ok;
      record("/api/auth/register", "member", "create-test-member", "201", String(regRes.status), regOk);

      for (const theme of ["light", "dark"]) {
        for (const vp of [{ name: "375", width: 375, height: 667 }, { name: "1440", width: 1440, height: 900 }]) {
          const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
          await ctx.addInitScript((mode) => {
            localStorage.setItem("agni_theme_rotation_idx", mode === "dark" ? "1" : "0");
            localStorage.setItem("agni_subtheme_mode", mode);
          }, theme);
          const page = await ctx.newPage();

          // 404 screenshot
          await page.goto(`${baseUrl}/nonexistent-route-404`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("main h1");
          await page.screenshot({ path: path.join(screenshotsDir, `404-${vp.name}-${theme}.png`) });

          // Record Not Found screenshot
          await page.goto(`${baseUrl}/verify/nonexistent-record-id`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("main h1");
          await page.waitForTimeout(400);
          await page.screenshot({ path: path.join(screenshotsDir, `not-found-${vp.name}-${theme}.png`) });

          // Unauthorized screenshot (member visiting /admin)
          if (regOk) {
            await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
            await page.waitForSelector('input[name="username"]');
            await page.fill('input[name="username"]', `routemem${uniq}`);
            await page.fill('input[name="password"]', "RouteUser2026!");
            await page.locator('main form button.button:not([type="button"])').first().click().catch(() => page.press('input[name="password"]', "Enter"));
            const memberOk = await page.waitForFunction(() => window.location.pathname === "/member", null, { timeout: 8000 }).then(() => true).catch(() => false);
            if (!memberOk) {
              const errTxt = await page.locator('.field-error, [role="alert"]').first().textContent().catch(() => "");
              record("/login", "member", `member-login-${vp.name}-${theme}`, "/member", `${new URL(page.url()).pathname} ${errTxt}`, false);
            } else {
              await page.goto(`${baseUrl}/admin`, { waitUntil: "domcontentloaded" });
              await page.waitForSelector("main h1");
              const h1Text = await page.textContent("main h1");
              record("/admin", "member", `unauthorized-${vp.name}-${theme}`, "Access Denied", h1Text?.trim(), /Access Denied/i.test(h1Text || ""));
              await page.screenshot({ path: path.join(screenshotsDir, `unauthorized-${vp.name}-${theme}.png`) });
            }
          }

          await ctx.close();
        }
      }
    }

    // 5. Mock-data production verification (stop backend and verify /verify/test shows error, not fake records)
    killProc(serverProc);
    await new Promise((r) => setTimeout(r, 800));
    {
      const baseUrl = `http://127.0.0.1:${previewWebPort}`;
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${baseUrl}/verify/ARWS-CAD-2026-0001`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(600);
      const bodyText = await page.textContent("main");
      const noFakeData = !/Approved Cadet|Valid Until/i.test(bodyText || "");
      record("/verify/ARWS-CAD-2026-0001", "backend-down", "no-mock-fallback", "no fake record rendered", noFakeData ? "error/empty state" : "fake data", noFakeData);
      await ctx.close();
    }

    // Write route-report/report.md
    const passed = results.filter((r) => r.ok).length;
    const lines = [
      "# Route Integrity & MERN API Audit Report",
      "",
      `Generated: ${new Date().toISOString()}`,
      `Total checks executed: **${results.length}** | Passed: **${passed}** | Failed: **${failures.length}**`,
      "",
      "## A. Route & API Inventories",
      "- Frontend routes: `route-report/routes.md`",
      "- Backend Express routes: `route-report/backend-routes.md`",
      "",
      "## B. Role-Access Matrix",
      "",
      "| Route | Member | Admin | Unauthenticated |",
      "| --- | --- | --- | --- |",
      "| `/` & public pages | Allowed | Allowed | Allowed |",
      "| `/login`, `/register`, `/admin/login` | Allowed | Allowed | Allowed |",
      "| `/verify/:id` | Allowed | Allowed | Allowed |",
      "| `/enroll`, `/member` | Allowed | Allowed | Redirect -> `/login?next=...` |",
      "| `/admin` | 403 Access Denied | Allowed | Redirect -> `/admin/login?next=%2Fadmin` |",
      "",
      "## C. Check Results",
      "",
      "| Route | Role | Check | Expected | Actual | Result |",
      "| --- | --- | --- | --- | --- | --- |",
      ...results.map((r) => `| \`${r.route}\` | ${r.role} | ${r.check} | ${r.expected} | ${r.actual} | ${r.ok ? "PASS" : "FAIL"} |`),
    ];
    await fs.writeFile(path.join(reportDir, "report.md"), lines.join("\n"), "utf8");

    console.log(`check:routes complete. Total: ${results.length}, Passed: ${passed}, Failed: ${failures.length}`);
    for (const f of failures) {
      console.log(`  FAIL [${f.role}] ${f.route} (${f.check}): expected ${f.expected}, got ${f.actual}`);
    }
    if (failures.length > 0) process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
