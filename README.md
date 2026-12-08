# Kunci Gitar Bali

An offline-first Balinese pop guitar songbook built with React Native, Expo Router, gluestack UI v3, NativeWind, and TypeScript. Indonesian UI, ten source-linked catalogue entries, local personal charts, transposition, fingering diagrams, favorites, text controls, screen-awake mode, and backup/restore.

**Status:** reader implemented; the requested ten-song bundled-content MVP is pending authorized song content and native iPhone verification. Catalogue entries are titles and sources, not playable song charts. The built-in practice example is original and explicitly separate from catalogue songs.

## Run

Node 22.13+ recommended (CI uses Node 24).

```sh
npm ci
npm start
# Scan the Expo QR code with a compatible Expo Go app on iPhone.
# Use a Mac with Xcode for npm run ios.
```

The app uses Expo SDK 58. Expo Go must support that SDK; otherwise use an EAS development build after configuring your own Expo project and credentials.

```sh
npm run lint
npm run typecheck
npm test
npm run export:web
npm run test:e2e
```

For E2E on a new machine: `npx playwright install --with-deps chromium`. Web build is for verification; native iOS is the primary target. Browser caching is not an offline-install mechanism. Native installed apps bundle code/catalogue; browser tests disable networking after the app has loaded.

## Personal charts

Open a song → **Tambah chord** → enter content you can use → confirm usage rights → save.

```text
{section: Latihan chord}
[C] [G] [Am] [F]
```

This is a generic exercise, not a transcription of any catalogue song. Enter chords in brackets before their lyric segment. Common chord names and slash bass notes transpose; unusual annotations remain unchanged. Basic major/minor/seventh diagrams are included; extended chords display an explicit unsupported message.

**Ekspor cadangan** downloads JSON on web and opens the system share sheet on native. **Pulihkan cadangan** accepts pasted JSON and replaces existing preferences and charts; retain a backup before restoring. Clearing browser data or deleting the native app removes local charts.

Tracking issue: [MVP implementation and release gates](https://github.com/ditrois/kunci-gitar-bali/issues/1).

## Documentation

- [UI redesign and component provenance](docs/UI_REDESIGN.md)
- [MVP plan and catalogue](docs/MVP_PLAN.md)
- [Validation evidence and remaining work](docs/VALIDATION.md)
- [Privacy](docs/PRIVACY.md)
- [Source provenance](src/catalogue.json)

No credentials, website lyric bodies, recordings, or personal chart files are included.

## Security and contribution

Use ordinary authenticated Git pushes and pull requests. The historical one-off
API uploader is retired: constructing a new commit over the latest remote parent
could overwrite another contributor's work from a stale local tree.

Never commit personal chart backups, credentials, signing keys or licensed song
content without permission. See [SECURITY.md](SECURITY.md). Public source access
does not mean the native app is ready for an App Store release.
