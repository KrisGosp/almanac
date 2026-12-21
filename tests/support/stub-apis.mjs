import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const fixtures = new URL("../../fixtures/", import.meta.url);
const scenarios = JSON.parse(readFileSync(new URL("scenarios.json", fixtures), "utf8"));
const apiOfHost = { "api.open-meteo.com": "openMeteo", "date.nager.at": "nager", "dummyjson.com": "dummyjson" };
const localHosts = new Set(["127.0.0.1", "localhost"]);
const cors = { "access-control-allow-origin": "*" };

const pages = new WeakMap();
function stateOf(page) {
  if (!pages.has(page)) pages.set(page, { errors: [], deliberate: new Set() });
  return pages.get(page);
}

export function consoleErrors(page) {
  const state = stateOf(page);
  page.on("console", (message) => {
    if (message.type() === "error" && !state.deliberate.has(message.location().url)) state.errors.push(message.text());
  });
  page.on("pageerror", (error) => state.errors.push(error.message));
  return state.errors;
}

export async function stubApis(page, scenarioName, overrides = {}) {
  const scenario = scenarios[scenarioName];
  if (!scenario) throw new Error(`unknown scenario ${scenarioName}. Known: ${Object.keys(scenarios).join(", ")}`);
  const responses = { ...scenario.apis, ...overrides };
  const state = stateOf(page);
  await page.clock.install({ time: scenario.clock });
  await page.route(
    (url) => !localHosts.has(url.hostname),
    async (route) => {
      const url = route.request().url();
      const api = apiOfHost[new URL(url).hostname];
      const configured = api && responses[api];
      const response = typeof configured === "object" ? configured[new URL(url).pathname.match(/\/(\d{4})\//)?.[1]] : configured;
      if (response === "fail" || response === "hang") state.deliberate.add(url);
      if (response === "hang") return;
      if (response === "fail") return route.fulfill({ status: 500, headers: cors, body: "" });
      if (response) return route.fulfill({ path: fileURLToPath(new URL(response, fixtures)), contentType: "application/json", headers: cors });
      state.errors.push(`aborted ${api ? "unconfigured API" : "external"} request: ${url}`);
      return route.abort();
    },
  );
}
