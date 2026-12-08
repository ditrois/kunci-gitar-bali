# Gluestack UI redesign

The interface uses gluestack UI v3 and NativeWind 4 with a charcoal background, amber accents, Lucide icons, and Indonesian labels. The library has illustrated song cards, artist filters, search, and bottom navigation. The reader groups transposition, text size, and screen-awake controls above the chart. The editor and settings share the same visual system.

Existing charts, favorites, and text preferences retain the original `kunci-gitar-bali.v1` storage key. Expo Router provides library and `/song/[id]` routes; shared state lives above the routes so navigation retains saved preferences. The screen-awake effect releases only a successfully acquired lock.

## Components and provenance

`src/components/ui/` contains the official stable gluestack v3 source for Box, Card, Text, Button, Input, Textarea, Checkbox, Badge, and GluestackUIProvider. Source: [gluestack/gluestack-ui main-v3](https://github.com/gluestack/gluestack-ui/tree/cccec50007704ada95d6a6cb50b3829d563dc144/apps/starter-kit-expo/components/ui). The upstream MIT notice is preserved in [GLUESTACK_LICENSE.txt](GLUESTACK_LICENSE.txt).

Box, Card, and Text use their React Native wrappers on both native and web, so accessibility props and text layout pass through React Native Web consistently. The provider retains its upstream web implementation for theme variables. Inputs supply explicit accessible labels; decorative artwork is generated from shapes and icons.

Core and utils are pinned to stable `3.0.12`; this implementation does not use the gluestack v5 alpha CLI. Required web accessibility peers are declared explicitly. `.npmrc` uses legacy peer resolution to prevent npm from pulling unrelated alpha packages through upstream peer metadata; `package-lock.json` records the validated installation. NativeWind's Tailwind content scan covers only app source rather than safelisting every theme combination.

TypeScript checks every app and component source. Its script increases Node's stack size because TypeScript 6 otherwise overflows while evaluating gluestack's nested generic types; it does not disable type checking. Lint excludes vendored components and checks app code and configuration.

## Verification

The web provider now applies its theme in a layout effect rather than rendering
an inline script tag. This avoids React 19.3's unsupported client-script warning
and removes string-evaluated HTML/script insertion; upstream license notices are
retained. System-theme subscriptions also follow the selected mode.

Three phone-sized browser regression tests cover the redesigned library, reader, editor, settings, direct routes, persistence, offline interactions after initial load, and backup/restore. Screenshots are in `docs/screenshots/`; all chart text shown is an original test exercise. The tests check browser errors and reader/icon geometry as well as functional behavior. The expected network-disconnected resource error is excluded during the intentional offline test.

Web production export and iOS Hermes export verify bundling. iOS export is not a native build or simulator test. Native safe areas, keyboard behavior, VoiceOver, and app lifecycle still require iPhone QA as described in [VALIDATION.md](VALIDATION.md).
