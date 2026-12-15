
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      ".claude/**",
      "next-env.d.ts",
      "eslint-report.json",

      // Generated PWA files
      "public/sw.js",
      "public/workbox-*.js",
      "public/fallback-*.js",
      "public/swe-worker-*.js",
      "public/worker-*.js",
    ],
  },
];

export default eslintConfig;
