// Usage: node .claude/skills/verify-almanac/scripts/cleanup.mjs
import { spawnSync } from "node:child_process";
import { clearState, listeningPids, portIsFree, readState } from "./state.mjs";

const state = readState();
if (!state) {
  console.log("nothing to clean: no server recorded");
  process.exit(0);
}

// A stale state file can name a pid the OS has since reused, so only the port owner is stopped.
const owned = listeningPids(state.port).includes(state.pid);
if (owned) {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(state.pid), "/T", "/F"], { stdio: "inherit" });
  } else {
    // launch.mjs starts the server detached, so its pid leads its own process group.
    process.kill(-state.pid, "SIGTERM");
  }
}

const deadline = Date.now() + 15_000;
while (Date.now() < deadline && !(await portIsFree(state.port))) {
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (!(await portIsFree(state.port))) {
  console.error(`port ${state.port} is still taken after stopping pid ${state.pid}. Not killing anything else.`);
  process.exit(1);
}
clearState();
console.log(`${owned ? "stopped" : "did not find a server at"} pid ${state.pid}; port ${state.port} is free. Evidence under artifacts/verify/ is kept.`);
