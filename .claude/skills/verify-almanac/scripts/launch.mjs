// Usage: node .claude/skills/verify-almanac/scripts/launch.mjs [--port 3418]
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { arg, gitHead, portIsFree, processIsAlive, readState, root, stateDir, writeState } from "./state.mjs";

const port = Number(arg("port", "3418"));
const url = `http://127.0.0.1:${port}`;
const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");

const previous = readState();
if (previous && processIsAlive(previous.pid)) {
  console.error(`refused: this run already owns pid ${previous.pid} on ${previous.url}. Run cleanup.mjs first.`);
  process.exit(1);
}
if (!(await portIsFree(port))) {
  console.error(`refused: port ${port} is taken by a process this skill did not start. Pick another with --port.`);
  process.exit(1);
}

console.log("building: next build");
const build = spawnSync(process.execPath, [nextBin, "build"], { cwd: root, stdio: "inherit" });
if (build.status !== 0) {
  console.error(`next build failed with exit code ${build.status}`);
  process.exit(1);
}

const log = join(stateDir, "server.log");
mkdirSync(stateDir, { recursive: true });
const out = openSync(log, "w");
const server = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd: root,
  detached: true,
  stdio: ["ignore", out, out],
  windowsHide: true,
});
server.unref();
const state = {
  pid: server.pid,
  port,
  url,
  head: gitHead(),
  buildId: readFileSync(join(root, ".next", "BUILD_ID"), "utf8").trim(),
  log,
  startedAt: new Date().toISOString(),
};
writeState(state);

const deadline = Date.now() + 60_000;
while (Date.now() < deadline) {
  if (!processIsAlive(server.pid)) {
    console.error(`server exited during startup. See ${log}`);
    process.exit(1);
  }
  try {
    const response = await fetch(url);
    if (response.ok && (await response.text()).includes("<h1")) {
      console.log(`ready: ${url} pid ${server.pid} build ${state.buildId} head ${state.head}`);
      process.exit(0);
    }
  } catch {
    // not listening yet
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}
console.error(`not ready after 60 s. See ${log}. Run cleanup.mjs.`);
process.exit(1);
