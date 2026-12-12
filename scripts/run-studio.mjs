import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const pathInRepo = (path) => fileURLToPath(new URL(path, import.meta.url));
const python = process.env.VIRALCLIP_PYTHON || pathInRepo(
  process.platform === "win32" ? "../.venv/Scripts/python.exe" : "../.venv/bin/python",
);
const vite = pathInRepo("../node_modules/vite/bin/vite.js");
const workbench = pathInRepo("../frontend/dist/index.html");
const backendPort = 8010;
const sitePort = 5173;

function checkPort(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", () => reject(new Error(`Port ${port} is already in use. Stop the other process and retry.`)));
    probe.listen(port, "127.0.0.1", () => probe.close(resolve));
  });
}

async function waitForService(server, port, route) {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline && server.exitCode === null && !server.killed) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}${route}`, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return;
    } catch {
      // The server may still be starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`The Studio service on port ${port} did not start. Check the log above.`);
}

let backend;
let website;
let closing = false;

function stop(code) {
  if (closing) return;
  closing = true;
  process.exitCode = code;
  for (const child of [website, backend]) {
    if (child?.pid && child.exitCode === null) child.kill();
  }
}

function start(command, args, env = process.env) {
  const child = spawn(command, args, { cwd: root, env, stdio: "inherit", windowsHide: true });
  child.once("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.once("exit", (code) => stop(code ?? 1));
  return child;
}

process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));

try {
  if (!existsSync(python)) throw new Error("Create .venv and install requirements.txt before starting the Studio.");
  if (!existsSync(vite)) throw new Error("Install the website dependencies before starting the Studio.");
  if (!existsSync(workbench)) throw new Error("Build the workbench with npm --prefix frontend run build.");
  await Promise.all([checkPort(backendPort), checkPort(sitePort)]);
  if (!closing) {
    backend = start(python, ["-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", String(backendPort), "--no-proxy-headers"]);
    await waitForService(backend, backendPort, "/api/health");
  }
  if (!closing) {
    website = start(process.execPath, ["--env-file-if-exists=.env.local", vite, "dev", "--host", "127.0.0.1", "--port", String(sitePort), "--strictPort"], {
      ...process.env,
      VIRALCLIP_LOCAL: "1",
      VITE_VIRALCLIP_LOCAL: "1",
    });
    await waitForService(website, sitePort, "/api/health");
    if (!closing) console.log(`ViralClip website and Studio: http://127.0.0.1:${sitePort}/`);
  }
} catch (error) {
  if (!closing) {
    console.error(error.message);
    stop(1);
  }
}
