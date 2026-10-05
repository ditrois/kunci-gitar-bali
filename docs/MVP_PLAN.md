# Kunci Gitar Bali — MVP plan

## Product

An Indonesian-language, offline-first iOS guitar songbook for Balinese pop. React Native + Expo; Android compatibility and a web verification build are secondary surfaces.

## Requested goal and actual boundary

The requested release is ten offline pop-song charts selected from https://chordlagubali.blogspot.com/. Only factual song metadata and source URLs are bundled. Full lyrics and transcriptions are not copied from the site. The app supports user-supplied ChordPro content locally and an explicitly original demonstration. The requested ten-chart release remains blocked until suitable content is supplied and native iPhone verification is completed. A working reader is not evidence that the ten charts are ready.

## Selected catalogue

| ID      | Artist              | Song                          | Content |
| ------- | ------------------- | ----------------------------- | ------- |
| song-1  | Lolot               | Putri Bali                    | Pending |
| song-2  | Lolot               | Capung Gantung                | Pending |
| song-3  | Lolot               | Tresna Memaksa                | Pending |
| song-4  | KIS Band            | Berbohonglah                  | Pending |
| song-5  | KIS Band            | Sayang Kita Pasti Bisa (SKPB) | Pending |
| song-6  | KIS Band            | FullMoon                      | Pending |
| song-7  | Dek Ulik ft Lolak   | Meli Sambuk di Dawan          | Pending |
| song-8  | Dek Ulik            | Sadar Beli                    | Pending |
| song-9  | Leeyonk Sinatra     | Kamu Sing Nawang              | Pending |
| song-10 | Jun Bintang ft Tika | Sakit                         | Pending |

The blog's Sadar Beli entry is labeled lyrics-only; its guitar arrangement needs independent preparation. Selection reflects artist preferences and available entries, not verified beginner difficulty. Source URLs and exact source titles live in src/catalogue.json. Feed metadata checked on 2026-10-05, 237 entries; source bodies are not committed.

## Implementation milestones

1. Establish repository, catalogue provenance, plan, and issue.
2. Build library: title/artist search, artist filters, favorites, empty states.
3. Build reader: structured ChordPro parsing, transposition, diagram modal, adjustable text, screen-awake toggle.
4. Store personal charts and preferences offline. Add validation, explicit content-use confirmation, deletion confirmation, backup export, and restore.
5. Validate musical transformations and corrupt-data handling with automated tests; exercise reader, restart persistence, filters, and backup/restore in browser E2E.
6. Export the app, collect screenshots, push source and evidence, and record unresolved requirements in the issue.
7. Supply and review the ten permitted charts, then verify native behavior on iPhone. Only then mark requested MVP complete.

## Architecture

- src/catalogue.json: ten factual records, artist/title/source provenance, pending-content state.
- src/music.ts: pure parser, transposition including slash bass, chord extraction, fingering lookup.
- src/storage.ts: defensive version-one persistence decoding.
- App.tsx: library, reader, editor, diagrams; AsyncStorage persistence; Expo KeepAwake.
- No backend, login, scraping service, embedded browser, analytics, or audio recording.
- Each line consists of lyric segments with optional chord anchors, avoiding fixed-space alignment.
- Local storage key: kunci-gitar-bali.v1. Content is private to the device unless explicitly exported.

## Acceptance criteria

- [ ] Ten permitted song charts bundled and musically reviewed.
- [x] Library search, artist filters, favorites, and empty states work.
- [x] Imported chart displays chords anchored to text and section headings.
- [x] Transposition handles major/minor/seventh/slash chords and reset restores spelling.
- [x] Basic chord diagrams are available; unsupported extensions have an explicit fallback.
- [x] Favorites, charts, and text settings survive restart.
- [x] Reader and saved charts work with network disabled.
- [x] User can export and restore a valid backup; invalid data does not erase saved state.
- [x] Automated tests and TypeScript checks pass; web export succeeds.
- [ ] Physical iPhone: airplane mode, lifecycle, safe areas, keyboard, touch targets, large text, VoiceOver, screen-awake behavior.
- [x] All code, documentation, and available test evidence pushed to GitHub.

## Non-goals

Audio, YouTube playback, tuner, auto-scroll, payments, subscriptions, cloud sync, public content hosting, App Store submission, or artist artwork. TestFlight/App Store distribution requires developer credentials and a separate release task.

## Content handoff

Provide one ChordPro file per song or a collection that you are authorized to use. Files can be imported through the app's editor. To bundle them, update the catalogue's content status and a bundled-content map with provenance and permission records. Do not commit private personal charts or full unlicensed website extracts.

## Native test handoff

This execution host is Linux and cannot run Xcode or an iOS simulator. `npx expo start` can serve the app to a compatible Expo Go installation; simulator execution requires a Mac. EAS development builds are available after account/project configuration. No native test is claimed from browser results.
