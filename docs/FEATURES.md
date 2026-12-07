# locket.js - Full API Catalog

> **What is this file for?** This is the API reference: every class, method, parameter and return value in the current Node.js SDK (`0.0.x`). For a first run, read [README.md](../README.md); for step-by-step examples, read [INTEGRATION.md](INTEGRATION.md).

| If you want to... | Go to |
|:---|:---|
| Introduction, install & quick start | [README.md](../README.md) (EN) · [README_VI.md](../README_VI.md) (VI) |
| Step-by-step integration examples | [INTEGRATION.md](INTEGRATION.md) (EN) · [INTEGRATION_VI.md](INTEGRATION_VI.md) (VI) |
| Vietnamese version of this catalog | [FEATURES_VI.md](FEATURES_VI.md) |

> **Version:** 0.0.4 · **Package:** [locket.js on npm](https://www.npmjs.com/package/locket.js) · **License:** PolyForm-Noncommercial-1.0.0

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
│   ├── .user     -> UserModule     (profile & settings)
│   ├── .moments  -> MomentsModule  (media, feed, reactions)
│   ├── .friends  -> FriendsModule  (friends, groups, blocking)
│   └── .chat     -> ChatModule     (messages & WebSocket)
└── index.js exports all of the above, NoteType and ReactionEmoji
```

All module methods are `async` unless marked otherwise. The client is CommonJS: `const { LocketClient } = require("locket.js");`

## 2. `LocketClient`

| Member | Signature | Description |
|:---|:---|:---|
| constructor | `new LocketClient({ sessionPath, device })` | Creates the client; loads a saved session from `sessionPath` when present. |
| `login` | `await client.login(email, password)` | Authenticates with Firebase and persists the session. |
| `isAuthenticated` | `client.isAuthenticated()` | Returns `true` when a usable session exists. |
| `setDevice` | `client.setDevice(options)` | Replaces the device profile; accepts a `DeviceProfile` or plain options. |
| `postApi` | `await client.postApi(endpoint, payload, options)` | Low-level POST to a Locket backend endpoint (escapes when a module has no wrapper). |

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
| `userAgent` | getter | iOS-formatted User-Agent. |
| `analyticsData` | getter | Protobuf experiment flags and client metadata. |
| `defaultHeaders` | getter | Headers including `x-ios-bundle-identifier`. |
| `setCustomDevice(options)` | method | Switch to custom hardware values. |
| `enableAutoEmulation()` | method | Switch back to automatic presets. |
| `toDict()` | method | Serialize for session storage. |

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
| `getViews(momentUid)` | View count and viewers. |
| `react(momentUid, reaction)` | Add an emoji reaction. |
| `comment(momentUid, receiverUid, text)` | Comment (delivered as a chat message). |
| `markAsViewed(momentUid)` | Mark a moment as viewed. |
| `delete(momentUid)` | Delete one of your moments. |
| `getFilters()` | Available camera filters. |
| `getRollcallPosts(weekOfYear, year)` | Rollcall banner posts. |

`post()` options: `image` (path/Buffer/Storage URL), `video`, `caption`, `icon`, `colors` (hex pair), `textColor`, `noteType`, `isPrivate`, `recipients`. Images are converted to WebP with `sharp`; videos are compressed to HEVC under 6 MB with a thumbnail extracted automatically. `NoteType` and `caption_presets.json` provide 158+ gradient pill presets.

## 7. `client.friends`

| Method | Description |
|:---|:---|
| `getAllFriends()` | All friends with profile details. |
| `getGroupsAndFriends()` | Groups and their members. |
| `getFriendRequests()` | Incoming/outgoing requests. |
| `resolveInviteTokenFromUsername(username)` | Resolve a username to an invite token. |
| `fetchUserByInviteToken(inviteToken)` | Look up a user by invite token. |
| `sendRequest(userUid, source)` / `sendRequestByUsername(username)` | Send a friend request. |
| `acceptRequest(userUid)` | Accept a request. |
| `remove(userUid)` / `block(userUid)` / `unblock(userUid)` | Manage contacts (UID or `@username` where supported). |
| `suggestFriends(phoneContacts)` | Contact-based friend suggestions. |

## 8. `client.chat`

| Method | Description |
|:---|:---|
| `getConversations()` | Inbox list. |
| `getMessages({ otherUserId })` | History with one user (local cache + server fetch). |
| `sendMessage({ receiverUid, text })` | Send a direct message. |
| `sendMoment(receiverUid, momentUid, text)` | Share a moment into chat. |
| `sendReaction(conversationId, messageId, emoji)` | React with one emoji or a combo. |
| `removeReaction(conversationId, messageId)` | Remove a reaction. |
| `markAsRead({ conversationUid, sendReadReceipt })` | Mark read; `false` = ghost mode. |
| `deleteMessage(conversationUid, messageUid)` | Recall your own message. |
| `listenRealtime(otherUserId, onMessage, options)` | WebSocket listener with auto-reconnect (requires `ws`). |

## 9. Exceptions

All extend `LocketError`: `AuthenticationError`, `LocketAPIError` (with `statusCode` and `responseData`), `StorageUploadError`.

## 10. Packaging & publishing

```bash
npm test          # node --test tests/*.js
npm run lint      # syntax-check index.js and lib/
npm pack --dry-run
npm publish
```

`package.json` declares `exports`, TypeScript types (`index.d.ts`), keywords for npm search, and the PolyForm Noncommercial license. See [README.md](../README.md) for the disclaimer.
