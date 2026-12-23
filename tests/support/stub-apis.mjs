import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const fixtures = new URL("../../fixtures/", import.meta.url);
const { saved: savedPresets, ...scenarios } = JSON.parse(readFileSync(new URL("scenarios.json", fixtures), "utf8"));
const apiOfHost = { "api.open-meteo.com": "openMeteo", "date.nager.at": "nager", "dummyjson.com": "dummyjson" };
const localHosts = new Set(["127.0.0.1", "localhost"]);
const cors = { "access-control-allow-origin": "*" };

const pages = new WeakMap();
function stateOf(page) {
  if (!pages.has(page)) pages.set(page, { errors: [], deliberate: new Set(), asked: new Map() });
  return pages.get(page);
}

export function consoleErrors(page) {
  const state = stateOf(page);
  page.on("console", (message) => {
    const { url } = message.location();
    if (message.type() === "error" && !state.deliberate.has(url)) state.errors.push(url ? `${message.text()} ${url}` : message.text());
  });
  page.on("pageerror", (error) => state.errors.push(error.message));
  return state.errors;
}

export function savedPreset(name) {
  if (!savedPresets[name]) throw new Error(`unknown saved preset ${name}. Known: ${Object.keys(savedPresets).join(", ")}`);
  return structuredClone(savedPresets[name]);
}

function savedEntry(saved) {
  if (typeof saved.raw === "string") return { key: saved.key ?? "almanac", text: saved.raw };
  const data = typeof saved === "string" ? savedPreset(saved) : saved;
  return { key: data.version === 2 ? "almanac.v2" : "almanac", text: JSON.stringify(data) };
}

export async function seedSaved(page, saved) {
  await page.addInitScript(
    ({ key, marker, text }) => {
      try {
        if (localStorage.getItem(marker) !== null) return;
        localStorage.setItem(marker, "1");
        localStorage.setItem(key, text);
      } catch {}
    },
    { marker: "almanac.test-seeded", ...savedEntry(saved) },
  );
}

function nextAnswer({ asked }, url, configured) {
  const byYear = typeof configured === "object" && !Array.isArray(configured);
  const answers = [byYear ? configured[new URL(url).pathname.match(/\/(\d{4})\//)?.[1]] : configured].flat();
  const before = asked.get(url) ?? 0;
  asked.set(url, before + 1);
  return answers[Math.min(before, answers.length - 1)];
}

export async function stubApis(page, scenarioName, overrides = {}, { saved } = {}) {
  const scenario = scenarios[scenarioName];
  if (!scenario) throw new Error(`unknown scenario ${scenarioName}. Known: ${Object.keys(scenarios).join(", ")}`);
  const responses = { ...scenario.apis, ...overrides };
  const state = stateOf(page);
  if (saved !== undefined) await seedSaved(page, saved);
  await page.clock.install({ time: scenario.clock });
  await page.route(
    (url) => !localHosts.has(url.hostname),
    async (route) => {
      const url = route.request().url();
      const api = apiOfHost[new URL(url).hostname];
      const answer = nextAnswer(state, url, api && responses[api]);
      const response = answer === "fail" ? 500 : answer;
      if (response === "hang" || response >= 400) state.deliberate.add(url);
      if (response === "hang") return;
      if (typeof response === "number") return route.fulfill({ status: response, headers: cors, body: "" });
      if (response) return route.fulfill({ path: fileURLToPath(new URL(response, fixtures)), contentType: "application/json", headers: cors });
      state.errors.push(`aborted ${api ? "unconfigured API" : "external"} request: ${url}`);
      return route.abort();
    },
  );
}
