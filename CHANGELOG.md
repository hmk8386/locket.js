# Changelog

All notable changes to `locket.js` are documented in this file.

The format loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-26

### Added
- Full TypeScript definitions in `index.d.ts` covering `LocketClient` options, `UserModule`, `MomentsModule`, `FriendsModule`, `ChatModule`, `NoteType`, `ReactionEmoji`, and error classes.
- Unit tests for `DeviceProfile`, `UserModule`, `FriendsModule`, `ChatModule`, and `update-check.js`.
- CI lint step (`npm run lint`) in `.github/workflows/test.yml`.

## [0.0.8]

### Added
- Hosted bridge as the primary App Check token source (with optional token file fallback).
- Background version update check (`checkForUpdate`, `compareVersions`, `client.checkForUpdates()`).
- Video upload test tool under `tools/upload-video.js`.

### Fixed
- Bundled `ffmpeg-static` as an optional dependency by default and rejected empty media uploads before contacting Firebase Storage.

## [0.0.7]

### Added
- App Check status detection (`getAppCheckStatus()`), token providers (`createFileAppCheckProvider`, `createHttpAppCheckProvider`), and proxy configuration (`setAppCheckProxy()`).

## [0.0.6]

### Added
- Firebase App Check token support (`AppCheckManager`, `AppCheckError`, `exchangeDeviceCheckToken()`).

## [0.0.5]

### Added
- Docsify documentation website at `locket.js.org`, bilingual EN/VI documentation, and `TERMS_OF_USE.md`.

## [0.0.4]

### Changed
- Switched license to `PolyForm-Noncommercial-1.0.0`.
