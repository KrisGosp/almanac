// Usage: node .claude/skills/verify-almanac/scripts/doctor.mjs
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { listeningPids, processIsAlive, readState, root } from "./state.mjs";

const state = readState();
const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok, detail });

if (!state) {
  console.error("unhealthy: no server recorded. Run launch.mjs.");
  process.exit(1);
}

check("process alive", processIsAlive(state.pid), `pid ${state.pid}`);

const listeners = listeningPids(state.port);
check("port owned by our process", listeners.length > 0 && listeners.every((pid) => pid === state.pid), `port ${state.port} listeners ${listeners.join(",") || "none"}`);

const buildId = readFileSync(join(root, ".next", "BUILD_ID"), "utf8").trim();
check("serving the recorded build", buildId === state.buildId, `.next/BUILD_ID ${buildId}, launched ${state.buildId}`);

try {
  const response = await fetch(state.url);
  const html = await response.text();
  check("GET / returns the page", response.ok && html.includes("<h1"), `HTTP ${response.status}`);
} catch (error) {
  check("GET / returns the page", false, String(error));
}

for (const { name, ok, detail } of checks) console.log(`${ok ? "ok  " : "FAIL"} ${name} (${detail})`);
const healthy = checks.every((c) => c.ok);
console.log(healthy ? `healthy: ${state.url}` : "unhealthy: run cleanup.mjs, then launch.mjs");
process.exit(healthy ? 0 : 1);
