# locket.js - Integration Guide (English)

> **What is this file for?** Step-by-step examples for integrating the **Locket Camera API** into a Node.js app or bot with `locket.js`. For the full method catalog, see [FEATURES.md](FEATURES.md); for a quick overview, see [overview](overview.md).

| Document | Language | Role |
|:---|:---|:---|
| [INTEGRATION.md](INTEGRATION.md) | English | Primary |
| [INTEGRATION_VI.md](INTEGRATION_VI.md) | Tiếng Việt | Secondary |

---

## Table of contents

1. [Installation](#1-installation)
2. [Login & sessions](#2-login--sessions)
3. [Device emulation](#3-device-emulation)
4. [Photo moments & captions](#4-photo-moments--captions)
5. [Video moments](#5-video-moments)
6. [Feed & interactions](#6-feed--interactions)
7. [Friends & moderation](#7-friends--moderation)
8. [Chat & real-time WebSocket](#8-chat--real-time-websocket)
9. [Error handling](#9-error-handling)
10. [Next steps](#10-next-steps)

---

## 1. Installation

```bash
npm install locket.js
```

Requires **Node.js >= 18**. `sharp` and `ws` ship as package dependencies (`sharp` converts images to WebP, falling back to the original bytes if it cannot be loaded; `ws` is used only for real-time chat). Video compression and thumbnail extraction additionally need FFmpeg.

From source:

```bash
git clone https://github.com/hmk8386/locket.js.git
cd locket.js
npm install
```

## 2. Login & sessions

```js
const { LocketClient } = require("locket.js");

(async () => {
  const client = new LocketClient({ sessionPath: "session.json" });

  if (!client.isAuthenticated()) {
    await client.login("user@example.com", "password123");
  }

  console.log("UID:", client.session.uid);
})().catch(console.error);
```

The session (including the device profile) is persisted as JSON and reloaded on the next run, so you only log in once. Tokens are refreshed automatically; call `await client.session.refresh()` to force it.

## 3. Device emulation

By default the client emulates a random modern iPhone (iPhone 13 → iPhone 15 Pro). Provide a `DeviceProfile` when you need full control:

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
  buildNumber: "2523",
});

const client = new LocketClient({ sessionPath: "session.json", device });
console.log("User-Agent:", device.userAgent);

// later: client.setDevice({ autoEmulate: true }); to return to presets
```

## 4. Photo moments & captions

```js
const { NoteType } = require("locket.js");

// Preset gradient pill
await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.FLEX_DEN_HOI_THO_CUOI,
  isPrivate: false,
});

// Custom caption, icon and gradient
await client.moments.post({
  image: "photo.jpg",
  caption: "Weekend coffee ☕",
  icon: "✨",
  colors: ["#FF512F", "#DD2476"],
  textColor: "#FFFFFFE6",
});
```

Images are converted to WebP with `sharp` and uploaded through the Google Cloud Storage resumable protocol.

## 5. Video moments

```js
await client.moments.post({
  video: "clip.mp4",     // thumbnail is extracted automatically
  noteType: NoteType.MUSIC,
  caption: "Behind the scenes",
});
```

Videos at or above 6 MiB are compressed with FFmpeg to a ~5.65 MB target — HEVC (H.265) when the FFmpeg build exposes `libx265`, the target bitrate is at least 200 kbps, and resolution is preserved (the default), otherwise H.264. FFmpeg is bundled by default via the `ffmpeg-static` optional dependency (a system binary is also detected). If no binary is available, `post({ video })` throws `StorageUploadError` unless you pass an explicit thumbnail via `image`.

## 6. Feed & interactions

```js
const feed = await client.moments.getLatest();

const { moments, nextPageToken } = await client.moments.getMoments({ limit: 20 });
const page2 = await client.moments.getMoments({ limit: 20, pageToken: nextPageToken });

await client.moments.react(momentUid, "❤️");
await client.moments.comment(momentUid, friendUid, "Great shot!");
await client.moments.markAsViewed(momentUid);

const views = await client.moments.getViews(momentUid);
console.log("Views:", views.count);
```

## 7. Friends & moderation

```js
const friends = await client.friends.getAllFriends();
const groups = await client.friends.getGroupsAndFriends();

const inviteToken = await client.friends.resolveInviteTokenFromUsername("friend_username");
await client.friends.sendRequestByUsername("friend_username");
await client.friends.acceptRequest("TARGET_UID");

await client.friends.block("TARGET_UID");
await client.friends.unblock("TARGET_UID");
await client.friends.remove("TARGET_UID");
```

## 8. Chat & real-time WebSocket

```js
// Send a message or share a moment
await client.chat.sendMessage({ receiverUid: "FRIEND_UID", text: "Hey! ❤️" });
await client.chat.sendMoment("FRIEND_UID", "MOMENT_UID", "Look at this");

// Inbox and history
const conversations = await client.chat.getConversations();
const messages = await client.chat.getMessages({ otherUserId: "FRIEND_UID" });

// Reactions & read receipts
await client.chat.sendReaction(conversationId, messageId, "🔥🥰");
await client.chat.removeReaction(conversationId, messageId);
await client.chat.markAsRead({ conversationUid, sendReadReceipt: false }); // ghost mode

// Live listener (auto-reconnects; requires `ws`)
await client.chat.listenRealtime("FRIEND_UID", (msg) => console.log("New message:", msg));
```

## 9. Error handling

```js
const { AuthenticationError, LocketAPIError, StorageUploadError } = require("locket.js");

try {
  await client.login("user@example.com", "wrong_password");
} catch (err) {
  if (err instanceof AuthenticationError) console.error("Bad credentials:", err.message);
  else if (err instanceof LocketAPIError) console.error(`HTTP ${err.statusCode}:`, err.message);
  else if (err instanceof StorageUploadError) console.error("Upload failed:", err.message);
  else throw err;
}
```

## 10. Next steps

- Browse the [full API catalog](FEATURES.md) · [Tiếng Việt](FEATURES_VI.md).
- See the [quick start](overview.md#quick-start) in the README.
- Report bugs or request features in [GitHub Issues](https://github.com/hmk8386/locket.js/issues).

> locket.js is an unofficial, reverse-engineered SDK. It is not affiliated with Locket Camera, Inc. Use it responsibly and respect the platform's terms of service.
