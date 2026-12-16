// Usage: node .claude/skills/verify-almanac/scripts/drive.mjs --pr <label> --feature <name>
import { appendFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, webkit } from "@playwright/test";
import playwrightConfig from "../../../../playwright.config.ts";
import { arg, readState, root } from "./state.mjs";

const drivesDir = join(dirname(fileURLToPath(import.meta.url)), "drives");
const features = readdirSync(drivesDir)
  .filter((file) => file.endsWith(".mjs"))
  .map((file) => file.slice(0, -".mjs".length));

const pr = arg("pr");
const feature = arg("feature");
if (!pr || !/^[\w.-]+$/.test(pr)) {
  console.error("missing or invalid --pr <label>, for example --pr pr1");
  process.exit(1);
}
if (!features.includes(feature)) {
  console.error(`unknown --feature ${feature}. Files in scripts/drives/: ${features.join(", ")}`);
  process.exit(1);
}
const state = readState();
if (!state) {
  console.error("no server recorded. Run launch.mjs, then doctor.mjs.");
  process.exit(1);
}
const { default: recipe } = await import(pathToFileURL(join(drivesDir, `${feature}.mjs`)).href);

const outDir = join(root, "artifacts", "verify", pr);
mkdirSync(outDir, { recursive: true });
const transcript = join(outDir, `transcript-${feature}.md`);
writeFileSync(transcript, `# verify-almanac ${pr}\n\n- url: ${state.url}\n- head: ${state.head}\n- build: ${state.buildId}\n- feature: ${feature}\n- at: ${new Date().toISOString()}\n`);
const log = (line) => {
  console.log(line);
  appendFileSync(transcript, line + "\n");
};

let failed = 0;
for (const { name: profile, use: device } of playwrightConfig.projects) {
  const slug = profile.toLowerCase().replaceAll(" ", "-");
  const browser = await (device.defaultBrowserType === "webkit" ? webkit : chromium).launch();
  try {
    const context = await browser.newContext({ ...device });
    context.setDefaultTimeout(5000);
    const page = await context.newPage();
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    let captured = false;
    const capture = async () => {
      writeFileSync(join(outDir, `${feature}-${slug}.aria.txt`), await page.locator("html").ariaSnapshot());
      await page.screenshot({ path: join(outDir, `${feature}-${slug}.png`), fullPage: true });
      captured = true;
    };

    log(`\n## ${profile} (${device.defaultBrowserType}, ${device.viewport.width}x${device.viewport.height})\n`);
    let checks;
    try {
      checks = await recipe(page, { url: state.url, log, capture });
    } catch (error) {
      checks = [[`${feature} threw: ${error.message.split("\n")[0]}`, false]];
    }
    if (!captured) await capture();
    log(`- observed: ${JSON.stringify({ consoleErrors: errors })}`);
    checks.push(["no console errors", errors.length === 0]);

    for (const [name, ok] of checks) {
      log(`- ${ok ? "PASS" : "FAIL"} ${name}`);
      if (!ok) failed++;
    }
    log(`- evidence: artifacts/verify/${pr}/${feature}-${slug}.png, ${feature}-${slug}.aria.txt`);
  } finally {
    await browser.close();
  }
}

log(`\n${failed === 0 ? "RESULT PASS" : `RESULT FAIL (${failed} checks)`}`);
process.exit(failed === 0 ? 0 : 1);
