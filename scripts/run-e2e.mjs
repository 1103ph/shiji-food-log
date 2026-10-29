import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import process from "node:process";

const host = "127.0.0.1";
const port = "4173";
const url = `http://${host}:${port}`;
await mkdir("test-results", { recursive: true });

const server = spawn(
  process.execPath,
  ["./node_modules/vite/bin/vite.js", "preview", "--host", host, "--port", port],
  { cwd: process.cwd(), stdio: "ignore", windowsHide: true },
);

const waitForServer = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Preview server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("预览服务器未能按时启动");
};

let exitCode = 1;
try {
  await waitForServer();
  const tests = spawn(
    process.execPath,
    ["./node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    { cwd: process.cwd(), stdio: "inherit", windowsHide: true },
  );
  exitCode = await new Promise((resolve) => {
    tests.on("exit", (code) => resolve(code ?? 1));
    tests.on("error", () => resolve(1));
  });
} finally {
  if (!server.killed) server.kill("SIGTERM");
  await new Promise((resolve) => setTimeout(resolve, 500));
}
process.exit(exitCode);