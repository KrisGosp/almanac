import { clearState, listeningPids, portIsFree, readState, stopProcessGroup } from "./state.mjs";

const state = readState();
if (!state) {
  console.log("nothing to clean: no server recorded");
  process.exit(0);
}

const recordedPidOwnsPort = listeningPids(state.port).includes(state.pid);
if (recordedPidOwnsPort) stopProcessGroup(state.pid);

const deadline = Date.now() + 15_000;
while (Date.now() < deadline && !(await portIsFree(state.port))) {
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (!(await portIsFree(state.port))) {
  console.error(`port ${state.port} is still taken after stopping pid ${state.pid}. Not killing anything else.`);
  process.exit(1);
}
clearState();
console.log(`${recordedPidOwnsPort ? "stopped" : "did not find a server at"} pid ${state.pid}; port ${state.port} is free. Evidence under artifacts/verify/ is kept.`);
