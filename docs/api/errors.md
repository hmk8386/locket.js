# Errors

All custom error classes extend `LocketError`, which extends the built-in `Error`.

```js
const {
  LocketError,
  AuthenticationError,
  LocketAPIError,
  AppCheckError,
  StorageUploadError,
} = require("locket.js");
```

## Hierarchy

```text
Error
└── LocketError
    ├── AuthenticationError
    ├── LocketAPIError
    │   └── AppCheckError
    └── StorageUploadError
```

## Classes

### `LocketError`

Base class for SDK errors. `name` is `"LocketError"`.

### `AuthenticationError`

Thrown when login, token refresh or authentication state fails.

| Situation | Example message |
|:--|:--|
| Network failure during login | `Login request failed: fetch failed` |
| Firebase rejects credentials | `Login failed: INVALID_PASSWORD` |
| Login response lacks a token | `Login failed: missing idToken in response` |
| No refresh token available | `No refresh token available to renew session!` |
| Refresh request fails | `Token refresh failed: ...` |
| A request runs without authentication | `Not authenticated! Please call login() first.` |
| `getMoments()` without a signed-in user | `Not authenticated` |

### `LocketAPIError`

Thrown for Locket API and Firestore request failures.

| Property | Description |
|:--|:--|
| `statusCode` | HTTP status, or `null` for network failures |
| `responseData` | Parsed response body when available |

Example messages:

```text
API request to postMomentV2 failed: ...
Network request failed for postMomentV2: fetch failed
Firestore request failed
Post moment failed: ...
```

A `statusCode` of `null` usually means the request never produced an HTTP response: DNS failure, connection reset, TLS error or timeout.

### `AppCheckError`

Extends `LocketAPIError` (so `statusCode` / `responseData` and existing `instanceof LocketAPIError` checks keep working) with an additional `code` property: `"missing"`, `"expired"`, `"invalid"`, `"unavailable"` or `"exchange_failed"`.

Thrown when:

- `postApi(..., { requireAppCheck: true })` finds no usable App Check token before sending (`code: "missing"` / `"expired"`)
- the server rejects a request over App Check and one refresh-and-retry does not fix it (`code: "invalid"` / `"expired"` / `"missing"`, message states the cause and the fix)
- the DeviceCheck exchange or an HTTP token provider fails (`code: "exchange_failed"` / `"unavailable"`)

Check the current token state with `client.getAppCheckStatus()` before retrying. See [App Check tokens](client.md#app-check-tokens).

### `StorageUploadError`

Thrown when Firebase Storage upload or video compression fails.

| Situation | Example message |
|:--|:--|
| Remote media download fails | `Failed to download image from URL (403): ...` |
| Upload initialization fails | `Image upload initialization failed (403): ...` |
| Empty image data | `Cannot upload an empty image (0 bytes). ...` |
| Empty video data | `Cannot upload an empty video (0 bytes).` |
| Automatic video thumbnail extraction returns nothing | `Could not extract a thumbnail from the video. FFmpeg is required ...` |
| Upload URL is missing | `Missing upload URL from Firebase Storage` |
| Upload transfer fails | `Video data upload failed (500): ...` |
| Oversized video with compression disabled | `Video size (...) exceeds Locket's strict limit of 6 MB ...` |
| FFmpeg binary missing/unusable | `FFmpeg is required but no working ffmpeg binary was found. ...` |
| FFmpeg encoding fails | `Video compression failed during encoding.` |

## Plain `Error` cases

Some methods throw a regular `Error` rather than a custom class:

| Method | Condition |
|:--|:--|
| `chat.deleteMessage()` | Local cache identifies the message as someone else's |
| `chat.sendReaction()` | Local cache identifies the target as your own message |
| `chat.listenRealtime()` | The `ws` package cannot be loaded |
| `friends.sendRequestByUsername()` | Username cannot be resolved to a UID |
| `user.uploadAvatar()` | Avatar upload returns a non-200 status |

Check both custom classes and `Error` in defensive code.

## Handling pattern

```js
const {
  AuthenticationError,
  LocketAPIError,
  StorageUploadError,
} = require("locket.js");

try {
  await client.moments.post({
    image: "photo.jpg",
    caption: "Hello",
  });
} catch (error) {
  if (error instanceof AuthenticationError) {
    console.error("Session problem:", error.message);
  } else if (error instanceof LocketAPIError) {
    console.error("API problem:", error.statusCode, error.message);
    console.error("Response:", error.responseData);
  } else if (error instanceof StorageUploadError) {
    console.error("Media upload problem:", error.message);
  } else {
    throw error;
  }
}
```

## Practical guidance

- Catch `AuthenticationError` around login and around the first request of a long-running process. A refresh token can be revoked independently of your process.
- Log `statusCode` and `responseData` for `LocketAPIError`, but redact tokens and personal data.
- Treat storage errors as retryable only after checking the cause. Retrying an oversized video or unsupported codec will fail again.
- The SDK does not implement retry, circuit breaking or rate limiting. Add those policies in your application if needed.
