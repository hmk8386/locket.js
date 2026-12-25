# Advanced Usage

## Architecture at a glance

```text
LocketClient
├── device   → DeviceProfile   headers, User-Agent, analytics
├── session  → SessionManager  login, token refresh, persistence
├── user     → UserModule      profiles, avatars, client data
├── moments  → MomentsModule   media, feeds, reactions, comments
├── friends  → FriendsModule   requests, groups, blocking
└── chat     → ChatModule      messages, reactions, WebSocket
```

All API calls share the same session and device. Reuse one client per account rather than constructing a new client for every operation.

## Long-running process

A bot should log in once and let the session refresh itself:

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({
  sessionPath: process.env.LOCKET_SESSION_PATH || "locket.js_session.json",
});

async function ensureLogin() {
  if (!client.isAuthenticated()) {
    await client.login(process.env.LOCKET_EMAIL, process.env.LOCKET_PASSWORD);
  }
}

async function run() {
  await ensureLogin();

  const profile = await client.user.getProfile();
  console.log(`Running as ${profile.username}`);

  // Reuse the client for all later work.
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

`getValidToken()` refreshes the ID token automatically when it is close to expiry. If the refresh token is revoked, the next request throws `AuthenticationError`; catch it at the top level and require a new login rather than retrying forever.

## Low-level API access

Use `postApi()` for endpoints that do not have a wrapper:

```js
const result = await client.postApi("someEndpoint", {
  field: "value",
});

console.log(result);
```

The method adds the device headers, bearer token and analytics payload. It returns the `result` field when present, otherwise the full response body. It throws `LocketAPIError` for HTTP, network or body-level errors.

Do not bypass the feature modules for operations they already cover; the wrappers handle response unwrapping and local cache updates.

## Pagination

Moment history is cursor-based:

```js
async function getAllHistory() {
  const all = [];
  let pageToken = null;

  do {
    const page = await client.moments.getMoments({
      limit: 50,
      pageToken,
    });

    all.push(...page.moments);
    pageToken = page.nextPageToken;
  } while (pageToken);

  return all;
}
```

Keep the same filter and limit while following a cursor. Changing them between pages can produce gaps or duplicates.

## Real-time chat worker

```js
const controller = await client.chat.listenRealtime(
  "FRIEND_UID",
  async (event) => {
    console.log("event", event);
  },
  {
    autoReconnect: true,
    maxReconnects: 10,
    reconnectDelayMs: 2000,
  }
);

process.on("SIGINT", () => {
  controller.close();
  process.exit(0);
});
```

The listener resolves once the first socket is connected. Reconnects happen in the background. Attach diagnostics with:

```js
controller.on("error", (error) => {
  console.error("WebSocket error", error);
});
```

The controller's `on()` method attaches to the current socket only. After a reconnect, attach handlers again if needed.

## Local state

The SDK writes three kinds of files next to the session path:

| File | Purpose |
|:--|:--|
| `locket.js_session.json` (or your path) | Tokens and device profile |
| `my_moments_<uid>.json` | Recently posted moments |
| `chat_history.json` | Locally observed chat messages |

These files are plain JSON. They are not a full backup of server state and are not encrypted.

For containers, mount a durable volume for the session directory so tokens and device identity survive restarts:

```js
const client = new LocketClient({
  sessionPath: "/data/locket/session.json",
});
```

## Media pipeline

Image flow:

```text
input (path / Buffer / URL)
  → sharp WebP conversion (quality 85)
  → Firebase Storage resumable upload
  → download URL
  → postMomentV2
```

Video flow:

```text
input (path / Buffer / URL)
  → thumbnail extraction when no image is supplied
  → thumbnail upload to Firebase Storage
  → video size check inside uploadVideo()
  → optional optimizeVideo() with FFmpeg (at or above 6 MiB)
  → Firebase Storage resumable upload
  → download URL
  → postMomentV2
```

Video compression prefers HEVC when the FFmpeg build exposes `libx265` and the target bitrate is at least 200 kbps; otherwise it uses H.264 (very low bitrate targets use H.264 because x265 overshoots the size target there). The target is roughly 5.65 MB, below the 6 MiB upload threshold.

If you already have a Firebase Storage media URL, `post()` reuses it when the URL contains `firebasestorage.googleapis.com` and `alt=media` instead of uploading the bytes again.

## Session portability

A saved session is tied to an account and device profile. Moving it between machines is technically possible because it is only JSON, but:

- the refresh token is a credential
- the installation ID becomes shared across environments
- concurrent use of the same refresh token can invalidate a session

For multiple workers, prefer one account per worker and a session file per worker.

## Error and retry policy

The SDK does not implement retry or rate limiting. Production code should:

- retry only network failures and 5xx responses
- avoid retrying authentication failures without new credentials
- avoid retrying oversized media
- add backoff and jitter
- cap concurrent media uploads

Example wrapper:

```js
async function withRetry(operation, attempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const retryable =
        error.statusCode === null ||
        (error.statusCode >= 500 && error.statusCode < 600);

      if (!retryable || attempt === attempts) throw error;

      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }

  throw lastError;
}
```

Check `statusCode` defensively; plain `Error` instances do not have it.

## Responsible use

This is an unofficial client for a private backend. Keep request volume human-scale, do not spam accounts, do not scrape other users' data, and respect Locket's terms and community guidelines. Endpoint changes can break the SDK at any time.
