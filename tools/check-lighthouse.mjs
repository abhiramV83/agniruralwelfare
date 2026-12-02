import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import lighthouse from "lighthouse";
import { chromium } from "playwright";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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
  const npm = process.platform === "win32" ? "npm.cmd" : "npm";
  const apiPort = "5012";
  const webPort = "4183";
  const baseUrl = `http://127.0.0.1:${webPort}`;

  const serverProc = spawn("node", ["src/index.js"], {
    cwd: path.join(rootDir, "server"),
    env: { ...process.env, PORT: apiPort, NODE_ENV: "development" },
    stdio: "pipe",
  });

  const clientProc = spawn(npm, ["run", "preview", "--", "--port", webPort, "--strictPort"], {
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
    await waitForUrl(baseUrl, 20000);

    const port = 9229;
    browser = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: [`--remote-debugging-port=${port}`],
    });

    const routes = ["/", "/login", "/donate", "/contact"];
    for (const route of routes) {
      const runnerResult = await lighthouse(`${baseUrl}${route}`, {
        port,
        output: "json",
        logLevel: "error",
        onlyCategories: ["performance", "accessibility", "best-practices"],
        formFactor: "mobile",
        screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false },
      });
      const cats = runnerResult.lhr.categories;
      const audits = runnerResult.lhr.audits;
      console.log(
        `LIGHTHOUSE ${route} | Perf=${Math.round((cats.performance?.score || 0) * 100)} A11y=${Math.round((cats.accessibility?.score || 0) * 100)} BP=${Math.round((cats["best-practices"]?.score || 0) * 100)} | LCP=${audits["largest-contentful-paint"]?.displayValue} CLS=${audits["cumulative-layout-shift"]?.displayValue} TBT=${audits["total-blocking-time"]?.displayValue}`,
      );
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
