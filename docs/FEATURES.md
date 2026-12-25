# locket.js - Full API Catalog

> **What is this file for?** This is the API reference: every class, method, parameter and return value in the current Node.js SDK (`0.0.x`). For a first run, read [overview](overview.md); for step-by-step examples, read [INTEGRATION.md](INTEGRATION.md).

| If you want to... | Go to |
|:---|:---|
| Introduction, install & quick start | [overview](overview.md) (EN) · [tổng quan](overview-vi.md) (VI) |
| Step-by-step integration examples | [INTEGRATION.md](INTEGRATION.md) (EN) · [INTEGRATION_VI.md](INTEGRATION_VI.md) (VI) |
| Vietnamese version of this catalog | [FEATURES_VI.md](FEATURES_VI.md) |

> **Version:** 0.0.8 · **Package:** [locket.js on npm](https://www.npmjs.com/package/locket.js) · **License:** PolyForm-Noncommercial-1.0.0

---

## Table of contents

1. [Architecture overview](#1-architecture-overview)
2. [`LocketClient`](#2-locketclient)
3. [`DeviceProfile`](#3-deviceprofile)
4. [`SessionManager`](#4-sessionmanager)
5. [`client.user`](#5-clientuser)
6. [`client.moments`](#6-clientmoments)
7. [`client.friends`](#7-clientfriends)
8. [`client.chat`](#8-clientchat)
9. [Exceptions](#9-exceptions)
10. [Packaging & publishing](#10-packaging--publishing)

---

## 1. Architecture overview

```
locket.js/
├── LocketClient (entry point)
│   ├── .device   -> DeviceProfile  (iOS emulation, headers, analytics)
│   ├── .session  -> SessionManager (Firebase auth & token refresh)
│   ├── .appcheck -> AppCheckManager (App Check token: static/provider/file/HTTP/exchange, status & expiry)
│   ├── .user     -> UserModule     (profile & settings)
│   ├── .moments  -> MomentsModule  (media, feed, reactions)
│   ├── .friends  -> FriendsModule  (friends, groups, blocking)
│   └── .chat     -> ChatModule     (messages & WebSocket)
└── index.js exports the client, session/device classes, AppCheckManager, the four modules, NoteType, ReactionEmoji and the error classes
```

All module methods are `async` unless marked otherwise. The client is CommonJS: `const { LocketClient } = require("locket.js");`

## 2. `LocketClient`

| Member | Signature | Description |
|:---|:---|:---|
| constructor | `new LocketClient({ sessionPath, device, autoEmulate, appcheckToken, appcheckProvider, ...deviceOptions })` | Creates the client; loads a saved session from `sessionPath` when present. Individual device fields (e.g. `modelName`, `hardwareModel`) are forwarded to `DeviceProfile`. An explicitly passed `appcheckToken` wins over a token persisted in an older session file. |
| `login` | `await client.login(email, password)` | Authenticates with Firebase and persists the session. |
| `checkForUpdates` | `await client.checkForUpdates()` | Checks the npm registry once per process; if a newer version than installed exists, prints one update reminder line to stderr. Automatic on construction unless `checkForUpdates: false` / env `LOCKET_NO_UPDATE_CHECK=1`. |
| `isAuthenticated` | `client.isAuthenticated()` | Returns `true` when both `session.uid` and `session.idToken` are present (expiry is not checked). |
| `setDevice` | `client.setDevice(options)` | Updates the device profile in place from a plain options object (not a `DeviceProfile` instance) and saves the session. `{ autoEmulate: true }` re-enables presets; `{ autoEmulate: false, ...fields }` switches to custom values. |
| `appcheck` | `client.appcheck` | `AppCheckManager` instance (property). |
| `getAppCheckToken` | `await client.getAppCheckToken(forceRefresh)` | Resolves the current App Check token (provider cache → exchanged → static) or `null`; a known-expired JWT is refreshed via the provider or reported as `null`, never sent expired. |
| `getAppCheckStatus` | `client.getAppCheckStatus()` | `{ status, expiresAt, expiresInMs, hasProvider }` — `missing` / `expired` / `expiring` / `valid` / `unknown`, no network call. The bridge endpoint is the default primary source; `createHttpAppCheckProvider({ url, getIdToken })` points at your own endpoint instead, and a token file (`createFileAppCheckProvider(path)` / `appcheckFile`) is fallback-only. |
| `setAppCheckToken` | `client.setAppCheckToken(token)` | Sets the static token on the device profile, the manager and the saved session. |
| `setAppCheckProvider` | `client.setAppCheckProvider(provider)` | Sets a provider returning a token string or `{ token, ttl }` / `{ token, expiresIn }` / `{ token, expiresAt }`. Not persisted. |
| `setAppCheckProxy` / `appcheckProxyUrl` | `client.setAppCheckProxy(url, { secret })` or constructor option | Fetches fresh tokens automatically from a bridge endpoint (SDK sends the Firebase ID token as `Bearer`, optional `x-proxy-secret`); no manual token handling. Defaults to the hosted bridge (`DEFAULT_APPCHECK_PROXY_URL`); pass `""` to disable. |
| `exchangeDeviceCheckToken` | `await client.exchangeDeviceCheckToken(deviceToken, options)` | Exchanges an Apple DeviceCheck token via Firebase `exchangeDeviceCheckToken` and persists the issued App Check token. |
| `postApi` | `await client.postApi(endpoint, payload, options)` | Low-level POST to a Locket backend endpoint (escape hatch when a module has no wrapper). Sends `X-Firebase-AppCheck` when a token is available, throws on inner `result.errors` / `result.status >= 400`, retries once with a refreshed token on App Check rejection, and throws `AppCheckError` (with `code`) when App Check is the cause. `{ requireAppCheck: true }` fails fast before sending. |

## 3. `DeviceProfile`

Emulates an authentic iPhone for HTTP and WebSocket calls. `autoEmulate: true` (default) picks a random modern iPhone; `false` uses values you provide.

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",   // or "hw/iPhone16_1"
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
  buildNumber: "2523",
});
const client = new LocketClient({ sessionPath: "session.json", device });
```

| Member | Type | Description |
|:---|:---|:---|
| `autoEmulate` | boolean | Use built-in presets (`true`) or custom values (`false`). |
| `installationId` | string | 22-character installation identifier. |
| `bundleId` | string | Defaults to `com.locket.Locket`. |
| `appVersion` / `buildNumber` | string | Locket client version metadata. |
| `modelInfo` | object | `{ name, model, hw, ios }`. |
| `customUserAgent` / `customAnalytics` | any | Overrides used only in custom mode (`autoEmulate: false`). |
| `appcheckToken` / `instanceIdToken` | string \| null | Optional static `X-Firebase-AppCheck` fallback (prefer the client `appcheckProvider` for rotating tokens) / `Firebase-Instance-Id-Token` header values. |
| `userAgent` | getter | iOS-formatted User-Agent. |
| `analyticsData` | getter | Protobuf experiment flags and client metadata. |
| `defaultHeaders` | getter | Headers including `x-ios-bundle-identifier`; `postApi` may override `X-Firebase-AppCheck` with a fresher manager token. |
| `setCustomDevice(options)` | method | Switch to custom hardware values. |
| `enableAutoEmulation()` | method | Switch back to automatic presets. |
| `toDict()` | method | Serialize for session storage. |
| `DeviceProfile.fromDict(data)` | static | Restore a profile from the `toDict()` shape; falsy input returns a default profile. |

Built-in presets: iPhone 13 Pro, iPhone 13, iPhone 14 Pro, iPhone 14 Pro Max, iPhone 15 Pro.

## 4. `SessionManager`

| Method | Signature | Description |
|:---|:---|:---|
| `load` | `session.load()` | Load session JSON from disk. |
| `save` | `session.save()` | Persist session JSON (mode `0600` outside Windows). |
| `login` | `await session.login(email, password)` | Firebase password sign-in. |
| `refresh` | `await session.refresh()` | Force token renewal via Secure Token API. |
| `getValidToken` | `await session.getValidToken()` | Return a valid `idToken`, refreshing in the background when near expiry. |

## 5. `client.user`

| Method | Description |
|:---|:---|
| `getProfile(userUid = null)` | Current profile or another user by UID. |
| `getProfileByUsername(username)` | Resolve a `locket.cam/<username>` profile. |
| `updateProfile(kwargs)` | Low-level profile update. |
| `updateName(firstName, lastName)` | Change display name. |
| `updateBirthdate(birthdate)` | Set birthdate (`YYYY-MM-DD`). |
| `updateAvatar(imageOrUrl)` | Local path, bytes or Firebase Storage URL. |
| `uploadAvatar(filePathOrBytes)` | Upload a local avatar (auto WebP conversion). |
| `syncClientData(options)` | Sync app version / push notification settings. |
| `setNotificationToken(options)` | Register a push notification token. |

## 6. `client.moments`

| Method | Description |
|:---|:---|
| `post(options)` | Publish a photo/video moment; see options below. |
| `getLatest()` | Latest feed from friends. |
| `getMoments({ filteredByUserId, limit, pageToken })` | Cursor-paginated moment history; returns `{ moments, nextPageToken }`. |
| `getAllMyMoments(options)` | All of your own moments. |
| `getSharedMomentsByUsername(username, limit)` | A friend's latest shared moments. |
| `getSharedMomentsByUser(userUid, limit)` | Same, by UID. |
| `getViews(momentUid)` | View count and viewers, with Firestore `reactions` appended. |
| `react(momentUid, reaction = "❤️", fromMemory = false)` | Add an emoji reaction. |
| `comment(momentUid, receiverUid, text, fromMemory = false)` | Comment (delivered as a chat message). |
| `markAsViewed(momentUid)` | Mark a moment as viewed. |
| `delete(momentUid)` | Delete one of your moments. |
| `getFilters()` | Available camera filters. |
| `getRollcallPosts(weekOfYear?, year?, source = "banner")` | Rollcall banner posts; defaults to the current ISO week/year. |
| `uploadImage(filePathOrBytes, contentType = "image/webp")` | Upload an image; returns the Firebase Storage download URL. |
| `uploadVideo(videoPathOrBytes, options?)` | Upload a video (auto-compresses at >= 6 MiB); returns the download URL. |
| `optimizeVideo(videoInput, options?)` | Compress a video with FFmpeg; returns the encoded `Buffer`. |
| `extractThumbnail(videoInput, timestampSec = 1.0)` | Extract a frame as a WebP `Buffer` (empty buffer if FFmpeg produces nothing). |
| `buildOverlay(options?)` | Build a caption overlay object. Synchronous. |
| `recordPostedMoment(momentData)` | Record a posted moment in the local `my_moments_<uid>.json` cache. Synchronous. |

`post()` options: `image` (path/Buffer/Storage URL), `video`, `caption`, `noteType`, `icon`, `colors` (hex pair), `textColor`, `isPrivate` (`false`), `recipients` (`null` = all friends), `autoCompress` (`true`), `priority` (`"balanced"`), `progressCallback`. Images are converted to WebP with `sharp`; videos at or above 6 MiB are compressed with FFmpeg (HEVC when `libx265` is available and the target bitrate is at least 200 kbps, otherwise H.264) to a ~5.65 MB target, with a thumbnail extracted automatically when no image is supplied. Throws `StorageUploadError` when media data is empty or automatic thumbnail extraction fails (usually missing FFmpeg). `NoteType` and `caption_presets.json` provide 158 gradient pill presets.

## 7. `client.friends`

| Method | Description |
|:---|:---|
| `getAllFriends()` | All friends with profile details. |
| `getGroupsAndFriends()` | Groups and their members. |
| `getFriendRequests()` | Incoming/outgoing requests. |
| `resolveInviteTokenFromUsername(username)` | Resolve a username to an invite token. |
| `fetchUserByInviteToken(inviteToken)` | Look up a user by invite token. |
| `sendRequest(userUid, source = "inviteCardPopup")` / `sendRequestByUsername(username)` | Send a friend request. |
| `acceptRequest(userUid)` | Accept a request. |
| `remove(userOrUid)` / `block(userOrUid)` / `unblock(userOrUid)` | Manage contacts; accepts a UID, a username, or `@username`. |
| `suggestFriends(phoneContacts)` | Contact-based friend suggestions. |

## 8. `client.chat`

| Method | Description |
|:---|:---|
| `getConversations()` | Inbox list. |
| `getMessages({ otherUserId, conversationId, fetchServer = true })` | History with one user (server fetch, falling back to the local cache). |
| `fetchMessagesFromServer({ otherUserId, conversationId })` | Fetch messages from Firestore and mirror them into the local cache. |
| `sendMessage({ receiverUid, text, momentUid })` | Send a direct message (or a moment when `momentUid` is set). |
| `sendMoment(receiverUid, momentUid, text = null)` | Share a moment into chat. |
| `sendReaction(conversationId, messageId, emoji, validateReceiver = true)` | React with one emoji or a combo. |
| `removeReaction(conversationId, messageId)` | Remove a reaction. |
| `markAsRead({ conversationUid, otherUserId, sendReadReceipt = true })` | Mark read; `sendReadReceipt: false` = ghost mode. |
| `deleteMessage(conversationUid, messageUid, validateOwnership = true)` | Recall your own message. |
| `recordMessage(options)` | Record a message in the local `chat_history.json` cache. Synchronous. |
| `listenRealtime(otherUserId, onMessage, options)` | WebSocket listener with auto-reconnect (requires `ws`). |
| `ChatModule.getSupportedReactions()` | Static; returns a copy of the 10-emoji `ReactionEmoji.OFFICIAL_PALETTE`. |

## 9. Exceptions

All extend `LocketError`: `AuthenticationError`, `LocketAPIError` (with `statusCode` and `responseData`), `StorageUploadError`.

## 10. Packaging & publishing

```bash
npm test          # node --test tests/*.js
npm run lint      # syntax-check index.js and lib/
npm pack --dry-run
npm publish
```

Before publishing, bump the version in `package.json`/`package-lock.json` and sync this docs site in the same release: version strings (`docs/index.html`, `docs/home.md`, `docs/getting-started/installation.md`, this catalog EN/VI), the API catalog above, `docs/api/*`, and any guide whose behaviour changed. See `AGENTS.md` in the repository root.

`package.json` declares `exports`, TypeScript types (`index.d.ts`), keywords for npm search, and the PolyForm Noncommercial license. See [overview](overview.md) for the disclaimer.
