import { fileURLToPath, URL } from "node:url";
import js from "@eslint/js";
import { withVueTs, vueTsConfigs } from "@vue/eslint-config-typescript";
import { includeIgnoreFile } from "eslint/config";
import vue from "eslint-plugin-vue";
import globals from "globals";

export default withVueTs(
  includeIgnoreFile(fileURLToPath(new URL(".gitignore", import.meta.url)), {
    gitignoreResolution: true,
  }),
  { files: ["**/*.{vue,js,jsx,cjs,mjs,ts,tsx,cts,mts}"] },
  js.configs.recommended,
  vue.configs["flat/essential"],
  vueTsConfigs.recommended,
  {
    files: ["scripts/**/*", "src/**/*.test.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["scripts/**/*.{js,cjs}"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
