const { spawn, execSync } = require("node:child_process");
const path = require("node:path");

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
let isShuttingDown = false;
const activeProcesses = new Map();

// Helper to free ports from stale/orphaned processes before starting
function freePorts(ports) {
  if (process.platform !== "win32") return;
  try {
    const output = execSync("netstat -ano", { encoding: "utf8" });
    const lines = output.split(/\r?\n/);
    for (const port of ports) {
      const portRegex = new RegExp(`[:.]${port}\\s+.*\\bLISTENING\\s+(\\d+)`, "i");
      for (const line of lines) {
        const match = line.match(portRegex);
        if (match) {
          const pid = match[1];
          if (pid && pid !== String(process.pid) && pid !== "0") {
            try {
              execSync(`taskkill /F /PID ${pid} /T`, { stdio: "ignore" });
              console.log(`[dev-supervisor] Cleaned stale listener on port ${port} (PID: ${pid})`);
            } catch {}
          }
        }
      }
    }
  } catch {}
}

// Clean ports 5001 (API) and 5173 (Client)
freePorts([5001, 5173]);

function startService(name, dir) {
  if (isShuttingDown) return;

  const child = spawn(npm, ["run", "dev"], {
    cwd: path.resolve(dir),
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  activeProcesses.set(name, child);

  child.on("exit", (code, signal) => {
    activeProcesses.delete(name);
    if (isShuttingDown) return;

    console.warn(`\n[dev-supervisor] ${name.toUpperCase()} process exited (code: ${code}, signal: ${signal}).`);
    console.log(`[dev-supervisor] Auto-restarting ${name} in 1.2s to ensure the server runs continuously...\n`);

    setTimeout(() => {
      if (!isShuttingDown) {
        startService(name, dir);
      }
    }, 1200);
  });

  child.on("error", (err) => {
    console.error(`[dev-supervisor] Failed to spawn ${name}:`, err.message);
  });
}

// Start both server and client services under supervisor
startService("server", "server");
startService("client", "client");

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n[dev-supervisor] Received ${signal}. Shutting down all services cleanly...`);

  for (const [name, proc] of activeProcesses.entries()) {
    try {
      if (process.platform === "win32" && proc.pid) {
        spawn("taskkill", ["/pid", proc.pid, "/f", "/t"]);
      } else if (proc.pid) {
        proc.kill(signal);
      }
    } catch {}
  }
  setTimeout(() => process.exit(0), 1000);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

