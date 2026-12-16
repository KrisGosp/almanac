import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import boundaries from "eslint-plugin-boundaries";

const layers = ["domain", "platform", "ui", "app"];

const mayImport = {
  app: ["app", "ui"],
  ui: ["ui", "platform", "domain"],
  platform: ["platform"],
  domain: ["domain"],
};

const noPackages = {
  patterns: [
    {
      regex: "^[^./]",
      message: "domain and platform import no packages.",
    },
  ],
};

export default defineConfig([
  ...nextVitals,
  globalIgnores([".next/**", "node_modules/**", "artifacts/**", "test-results/**", "playwright-report/**", "next-env.d.ts"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/elements": layers.map((type) => ({ type, pattern: `src/${type}` })),
      "boundaries/include": ["src/**/*"],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: Object.entries(mayImport).map(([from, to]) => ({
            from: { element: { type: from } },
            allow: { to: { element: { types: to } } },
          })),
        },
      ],
      "boundaries/no-unknown-files": "error",
    },
  },
  {
    files: ["src/domain/**/*.{ts,tsx}", "src/platform/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", noPackages] },
  },
  {
    files: ["src/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": ["error", "window", "document", "navigator", "localStorage", "sessionStorage", "fetch"],
    },
  },
]);
