const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/**",
      "dist-ios/**",
      "playwright-report/**",
      "test-results/**",
      "src/components/ui/**",
    ],
  },
]);
