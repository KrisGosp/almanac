import { appendFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, webkit } from "@playwright/test";
import playwrightConfig from "../../../../playwright.config.ts";
import { consoleErrors, seedSaved, stubApis } from "../../../../tests/support/stub-apis.mjs";
import { arg, readState, root } from "./state.mjs";

const drivesDir = join(dirname(fileURLToPath(import.meta.url)), "drives");
const features = readdirSync(drivesDir)
  .filter((file) => file.endsWith(".mjs"))
  .map((file) => file.slice(0, -".mjs".length));

const pr = arg("pr");
const feature = arg("feature");
const liveUrl = arg("url");
if (!pr || !/^[\w.-]+$/.test(pr)) {
  console.error("missing or invalid --pr <label>, for example --pr pr1");
  process.exit(1);
}
if (!features.includes(feature)) {
  console.error(`unknown --feature ${feature}. Files in scripts/drives/: ${features.join(", ")}`);
  process.exit(1);
}
if (liveUrl !== undefined && !/^https?:\/\/[^/]+/.test(liveUrl)) {
  console.error(`invalid --url ${liveUrl}, for example --url https://almanac.example.com`);
  process.exit(1);
}
const state = liveUrl ? null : readState();
if (!liveUrl && !state) {
  console.error("no server recorded. Run launch.mjs, then doctor.mjs, or pass --url <url>.");
  process.exit(1);
}
const live = Boolean(liveUrl);
const url = live ? liveUrl.replace(/\/+$/, "") : state.url;
const notLaunched = "not recorded, --url drives a server Launch did not start";
const { default: recipe } = await import(pathToFileURL(join(drivesDir, `${feature}.mjs`)).href);

const outDir = join(root, "artifacts", "verify", pr);
mkdirSync(outDir, { recursive: true });
const transcript = join(outDir, `transcript-${feature}.md`);
writeFileSync(
  transcript,
  `# verify-almanac ${pr}\n\n- url: ${url}${live ? " (--url, live mode: real clock, real APIs)" : ""}\n- head: ${live ? notLaunched : state.head}\n- build: ${live ? notLaunched : state.buildId}\n- feature: ${feature}\n- at: ${new Date().toISOString()}\n`,
);
const log = (line) => {
  console.log(line);
  appendFileSync(transcript, line + "\n");
};

let failed = 0;
for (const { name: profile, use: device } of playwrightConfig.projects) {
  const slug = profile.toLowerCase().replaceAll(" ", "-");
  const browser = await (device.defaultBrowserType === "webkit" ? webkit : chromium).launch();
  const persistent = [];
  try {
    const errorLists = [];
    let lastPage;
    const open = async ({ scenario, overrides, saved, sameContextAs, profileDir } = {}) => {
      let context;
      let page;
      if (sameContextAs) {
        context = sameContextAs.context();
        page = await context.newPage();
      } else if (profileDir) {
        context = await (device.defaultBrowserType === "webkit" ? webkit : chromium).launchPersistentContext(profileDir, { ...device });
        persistent.push(context);
        page = context.pages()[0] ?? (await context.newPage());
      } else {
        context = await browser.newContext({ ...device });
        page = await context.newPage();
      }
      context.setDefaultTimeout(5000);
      errorLists.push(consoleErrors(page));
      if (scenario) await stubApis(page, scenario, overrides, { saved });
      else if (saved) await seedSaved(page, saved);
      lastPage = page;
      return page;
    };

    const evidence = new Set();
    const capture = async (suffix) => {
      const name = [feature, slug, suffix].filter(Boolean).join("-");
      writeFileSync(join(outDir, `${name}.aria.txt`), await lastPage.locator("html").ariaSnapshot());
      await lastPage.screenshot({ path: join(outDir, `${name}.png`), fullPage: true, animations: "disabled" });
      evidence.add(`${name}.png`).add(`${name}.aria.txt`);
    };

    log(`\n## ${profile} (${device.defaultBrowserType}, ${device.viewport.width}x${device.viewport.height})\n`);
    let checks;
    try {
      checks = await recipe({ url, live, profile, outDir, log, open, capture });
    } catch (error) {
      checks = [[`${feature} threw: ${error.message.split("\n")[0]}`, false]];
    }
    if (evidence.size === 0 && lastPage) await capture();
    const errors = errorLists.flat();
    log(`- observed: ${JSON.stringify({ consoleErrors: errors })}`);
    checks.push(["no console errors", errors.length === 0]);

    for (const [name, ok] of checks) {
      log(`- ${ok ? "PASS" : "FAIL"} ${name}`);
      if (!ok) failed++;
    }
    log(`- evidence: ${evidence.size === 0 ? "none" : `artifacts/verify/${pr}/${[...evidence].join(", ")}`}`);
  } finally {
    for (const context of persistent) await context.close().catch(() => {});
    await browser.close();
  }
}

log(`\n${failed === 0 ? "RESULT PASS" : `RESULT FAIL (${failed} checks)`}`);
process.exit(failed === 0 ? 0 : 1);
