# Validation — 2026-10-05

## Verified locally on Linux

| Check                    | Result     | Scope                                                                                                                                 |
| ------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                   | Pass       | App and configuration; vendored gluestack components excluded from lint                                                               |
| TypeScript               | Pass       | App, helpers, and test sources                                                                                                        |
| Logic tests              | 6 pass     | Chromatic transpose/reversal, slash chords, ChordPro anchors, fingering pitch classes, input/storage validation, catalogue provenance |
| Browser E2E              | 3 pass     | Phone-sized Chromium viewport; flows below                                                                                            |
| Web production export    | Pass       | Expo Metro bundle                                                                                                                     |
| iOS JavaScript export    | Pass       | Hermes bundle generation only; not Xcode compilation or device execution                                                              |
| Expo dependency versions | Pass       | `npx expo install --check`                                                                                                            |
| Expo Doctor              | 19/21 pass | Two online metadata/schema checks unavailable due connection/API failures; not claimed as passing                                     |

Browser E2E covers title/artist search, favorites, content-use confirmation, chart import, chord display and transposition, basic diagrams, unsupported diagram fallback, text size persistence, reload persistence, explicit demo labeling, empty states, confirmed chart deletion, export/restore, and invalid backup rejection. It also checks direct song links, settings navigation, compact 320px layout, visible reader content, favorite icon size, and browser runtime errors. Network is disabled after app initialization to verify local interaction; this does not establish web offline installation.

Screenshots use an original test exercise, not any pop-song transcription:

- [Library](screenshots/library.png)
- [Reader](screenshots/reader.png)
- [Chart editor](screenshots/editor.png)
- [Settings](screenshots/settings.png)
- [Compact phone library](screenshots/library-compact.png)

GitHub Actions also passed for commit `5c0ae19`: [successful run](https://github.com/ditrois/kunci-gitar-bali/actions/runs/37324484926).

Automated checks are defined in `.github/workflows/checks.yml`. CI status must be read from GitHub Actions; local success alone does not establish CI success.

## Outstanding requirements

1. **Song content:** all ten entries are metadata only. Provide authorized lyrics/charts and document provenance before bundling; then conduct musical review. Sadar Beli's source is lyrics-only, so a guitar arrangement still needs to be prepared.
2. **Native iPhone QA:** not run. Test airplane mode from cold launch, app restart, safe areas, keyboard/editor, system share sheet, screen-awake/lifecycle behavior, large text, VoiceOver, and iPad layout if tablet support is retained.
3. **Release:** no signed IPA, TestFlight upload, or App Store submission. Developer credentials and Expo/EAS project configuration are not supplied.

The requested ten-song native MVP is **not 100% complete**. The software reader is implemented and browser-verified; content and native QA remain release gates.

## Repository upload

Git HTTPS push returned an authentication error. The authorized GitHub API is used by `scripts/push-via-api.py` to upload the committed files, verify every blob SHA and the entire Git tree, create a commit, and advance main without force. Private personal charts, credentials, node_modules, build output, and website song bodies are excluded. Generated bundles can be recreated with the documented commands.
