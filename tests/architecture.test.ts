import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const probe = `__probe_${process.pid}`;
const probeParents = ["src/domain", "src/platform", "src/ui", "src/app", "src"].map((dir) => join(root, dir));

const importFrom = (layer: string, name: string) => `import { ${name} } from "../../${layer}/${probe}/target";\nexport const x = ${name};\n`;

const probes: [path: string, source: string, ruleIds: string[]][] = [
  [`src/domain/${probe}/target.ts`, `export const domain = "domain";\n`, []],
  [`src/platform/${probe}/target.ts`, `export const platform = "platform";\n`, []],
  [`src/ui/${probe}/target.ts`, `export const ui = "ui";\n`, []],

  [`src/domain/${probe}/imports-ui.ts`, importFrom("ui", "ui"), ["boundaries/dependencies"]],
  [`src/domain/${probe}/imports-react.ts`, `import { useState } from "react";\nexport const x = useState;\n`, ["no-restricted-imports"]],
  [`src/domain/${probe}/reads-window.ts`, `export const x = () => window.location.href;\n`, ["no-restricted-globals"]],
  [`src/domain/${probe}/reads-local-storage.ts`, `export const x = () => localStorage.getItem("k");\n`, ["no-restricted-globals"]],
  [`src/domain/${probe}/reads-document.ts`, `export const x = () => document.title;\n`, ["no-restricted-globals"]],
  [`src/domain/${probe}/reads-navigator.ts`, `export const x = () => navigator.language;\n`, ["no-restricted-globals"]],
  [`src/domain/${probe}/reads-session-storage.ts`, `export const x = () => sessionStorage.getItem("k");\n`, ["no-restricted-globals"]],
  [`src/domain/${probe}/calls-fetch.ts`, `export const x = () => fetch("/");\n`, ["no-restricted-globals"]],
  [`src/platform/${probe}/imports-ui.ts`, importFrom("ui", "ui"), ["boundaries/dependencies"]],
  [`src/platform/${probe}/imports-react.ts`, `import { useState } from "react";\nexport const x = useState;\n`, ["no-restricted-imports"]],
  [`src/app/${probe}/imports-platform.ts`, importFrom("platform", "platform"), ["boundaries/dependencies"]],
  [`src/app/${probe}/imports-domain.ts`, importFrom("domain", "domain"), ["boundaries/dependencies"]],
  [`src/${probe}/outside.ts`, `export const x = 1;\n`, ["boundaries/no-unknown-files"]],

  [`src/ui/${probe}/imports-domain.ts`, importFrom("domain", "domain"), []],
  [`src/ui/${probe}/imports-platform.ts`, importFrom("platform", "platform"), []],
  [`src/app/${probe}/imports-ui.ts`, importFrom("ui", "ui"), []],
  [`src/domain/${probe}/uses-intl.ts`, `export const x = () => new Intl.DateTimeFormat("en", { timeZone: "Europe/Sofia" }).format(new Date());\n`, []],
];

const eslint = new ESLint({ cwd: root });

async function ruleIds(file: string): Promise<string[]> {
  const [result] = await eslint.lintFiles([join(root, file)]);
  return result.messages.map((message) => message.ruleId ?? message.message);
}

function removeProbes() {
  for (const parent of probeParents) {
    for (const entry of readdirSync(parent, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name.startsWith("__probe_")) rmSync(join(parent, entry.name), { recursive: true, force: true });
    }
  }
}

beforeAll(() => {
  removeProbes();
  for (const [file, source] of probes) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), source);
  }
});

afterAll(removeProbes);

describe("layer boundaries", () => {
  for (const [file, , expected] of probes) {
    it(`${file.replace(probe, "<probe>")} reports ${JSON.stringify(expected)}`, async () => {
      expect(await ruleIds(file)).toEqual(expected);
    });
  }
});
