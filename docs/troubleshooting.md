# Troubleshooting

## Start with a minimal check

Run a small script before debugging a larger application:

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({ sessionPath: "locket.js_session.json" });

async function check() {
  console.log("authenticated:", client.isAuthenticated());
  console.log("uid:", client.session.uid);
  console.log("expiresAt:", client.session.expiresAt);
  console.log("device:", client.device.userAgent);

  if (!client.isAuthenticated()) {
    await client.login(process.env.LOCKET_EMAIL, process.env.LOCKET_PASSWORD);
  }

  const profile = await client.user.getProfile();
  console.log("profile:", profile.uid, profile.username);
}

check().catch(console.error);
```

## Common problems

### `fetch is not defined`

**Cause:** Node.js older than 18.

**Fix:** Upgrade Node.js and verify:

```bash
node --version
```

The package requires `>=18`.

### `Cannot find module 'locket.js'`

**Cause:** The package is not installed in the project that is running, or the process is running from a different directory.

**Fix:**

```bash
npm install locket.js
npm ls locket.js
```

If you installed globally, remember that Node does not resolve global packages by default.

### `sharp` fails to install

**Cause:** Native binary or platform mismatch, particularly in slim Docker images or unsupported architectures.

**Fix:**

- Use a supported Node.js and platform combination.
- Reinstall dependencies with `npm ci`.
- In containers, install the required system libraries for `sharp`.
- Do not ignore the install error; image conversion will fall back to raw bytes.

### Video compression or thumbnail extraction does not work

**Cause:** FFmpeg is unavailable — usually because the bundled `ffmpeg-static` optional dependency was skipped during install (`--no-optional`/`--ignore-scripts`) or its binary download failed.

**Fix:** Reinstall `locket.js` without `--no-optional`/`--ignore-scripts` so the bundled binary downloads, or install a system FFmpeg:

Confirm the binary is reachable:

```bash
ffmpeg -version
```

Image-only moments do not require FFmpeg.

### `Login failed: INVALID_PASSWORD` or `EMAIL_NOT_FOUND`

**Cause:** Firebase rejected the email/password pair.

**Fix:** Verify the credentials, confirm the account uses email/password sign-in, and check for whitespace or environment-variable quoting problems. The SDK does not implement other sign-in methods.

### `Login request failed: fetch failed`

**Cause:** Network, DNS, proxy or TLS failure before Firebase returned a response.

**Fix:** Test outbound access to `identitytoolkit.googleapis.com` and check proxy or corporate TLS settings.

### `Not authenticated! Please call login() first.`

**Cause:** A request was made before login, or the session file did not load.

**Fix:**

```js
if (!client.isAuthenticated()) {
  await client.login(email, password);
}
```

Also confirm that `sessionPath` points to the same file on every run.

### The session file is missing after login

**Cause:** `SessionManager.save()` swallows write errors. The directory may be read-only or the path may be invalid.

**Fix:** Check the directory permissions and confirm the path:

```js
console.log(client.session.sessionPath);
```

On non-Windows systems the file is written with mode `0600`. Containers need a writable mounted volume for persistence.

### `No refresh token available to renew session!`

**Cause:** The session has an ID token but no refresh token, or the saved session was edited.

**Fix:** Delete the session file and log in again.

### `Token refresh failed: ...`

**Cause:** The refresh token was revoked, expired, or the request failed.

**Fix:** Log in again. Do not loop on refresh failures; require new credentials.

### `Video size (...) exceeds Locket's strict limit of 6 MB`

**Cause:** Compression is disabled and the video is at or above 6,291,456 bytes.

**Fix:** Leave `autoCompress: true` (the default) or compress the file yourself. Installing FFmpeg is required for built-in compression.

### `Video compression failed during encoding.`

**Cause:** FFmpeg could not encode the input, perhaps because of an unsupported codec or a corrupt file.

**Fix:** Test the file with FFmpeg directly, try a different source file, or compress it before calling `uploadVideo()`.

### `Missing upload URL from Firebase Storage`

**Cause:** The storage upload initialization response did not include the expected resumable upload URL.

**Fix:** Confirm authentication is valid, retry once, and inspect the underlying HTTP response if the error repeats. This is an upstream/storage failure, not a file-path problem.

### `Image upload transfer failed (403): Permission denied`

**Cause:** For video moments this usually means FFmpeg is unavailable, `extractThumbnail()` returned an empty buffer, and the SDK tried to upload a 0-byte thumbnail; Firebase Storage rejects the transfer with 403. The same 403 appears when an empty image buffer is uploaded directly.

**Fix:** Make sure FFmpeg is available (it is bundled by default via `ffmpeg-static`; reinstall `locket.js` without `--no-optional`/`--ignore-scripts`, or use a system binary), or pass a custom thumbnail via `post({ video, image: "thumb.jpg" })`, then retry. Current versions reject empty thumbnails/images with a clearer `StorageUploadError` before uploading.

### `Could not extract a thumbnail from the video`

**Cause:** Automatic thumbnail extraction produced no frame, usually because FFmpeg is missing or the video is corrupt/unsupported.

**Fix:** Make sure FFmpeg is available (bundled by default via `ffmpeg-static`; reinstall without `--no-optional`/`--ignore-scripts`, or use a system build), verify the video plays, or supply an explicit thumbnail through `post({ video, image: "thumb.jpg" })`.

### `Cannot upload an empty image (0 bytes)` / `Cannot upload an empty video (0 bytes)`

**Cause:** The file, buffer, or extracted thumbnail was empty.

**Fix:** Check the input path/URL and, for video thumbnails, that FFmpeg is working.

### Friends or conversations are empty

**Cause:** Several listing methods intentionally return `[]` when Firestore cannot be reached or parsed. Individual friend profile failures can also produce `{ uid }` entries.

**Fix:** Confirm that the account is authenticated, that Firestore is reachable, and that the account actually has the expected data. Add your own logging around the call; the SDK does not log swallowed failures.

### `getMessages()` returns nothing

**Cause:** No conversation could be found for the supplied `otherUserId`, Firestore returned no messages, and the local history has no matching entries.

**Fix:** Try `getConversations()` to find the conversation UID, then pass `conversationId` directly. Check that the peer UID is correct.

### `Cannot recall/delete message ... because it was sent by someone else`

**Cause:** The local chat history says the message is not yours.

**Fix:** Only recall your own messages. If the cache is wrong, refresh the history or remove the cache after verifying the server state. Passing `false` as the third argument (`deleteMessage(conversationUid, messageUid, false)`) skips the local check, but the backend may still reject the request.

### `Cannot react to your own message`

**Cause:** The local chat history identifies the target message as yours.

**Fix:** React to the friend's message instead. Passing `false` as the fourth argument (`sendReaction(conversationId, messageId, emoji, false)`) skips the local check, but this can still fail server-side.

### `The 'ws' package is required for real-time streaming`

**Cause:** `ws` is not resolvable.

**Fix:**

```bash
npm install ws
```

`ws` is a normal dependency of `locket.js`; this usually indicates a broken install.

### Friend mutation fails with 401 / "Firebase App Check token is invalid"

**Cause:** A 401 from an endpoint such as `sendFriendRequest` has two common causes: an expired/invalid Firebase ID token, or a missing, expired or invalid `X-Firebase-AppCheck` token. App Check tokens live for about one hour. Pure Node.js cannot mint a valid one — Firebase only issues it from an Apple DeviceCheck/App Attest attestation made on a real iOS device. The SDK's default bridge endpoint handles fetching and refreshing automatically; its source is temporarily not public because getting it working took considerable reverse-engineering effort against undocumented APIs — it may be published at some point in the future, but not right now. Listing friends reads Firestore directly and may keep working while mutations fail.

**Fix:** First confirm which 401 it is by logging the error details:

```js
try {
  await client.friends.sendRequest("TARGET_USER_UID");
} catch (error) {
  console.error(error.statusCode, error.message, error.responseData);
}
```

If the message mentions App Check, first check the token state — the SDK now throws an `AppCheckError` (a `LocketAPIError` with a `code` of `missing` / `expired` / `invalid`) explaining the cause instead of an opaque 401/403, and `postApi()` already retries once with a refreshed token:

```js
console.log(client.getAppCheckStatus()); // { status: "expired", expiresAt, expiresInMs, ... }
```

Then let the SDK fetch a fresh token and retry. By default it always uses its bridge endpoint (no configuration needed); a token file is only a fallback, and your own endpoint or a DeviceCheck exchange also work:

```js
// Token captured from a request by the official Locket iOS app (valid ~1 hour):
client.setAppCheckToken(process.env.LOCKET_APPCHECK_TOKEN);
// or let the SDK fetch/refresh tokens from the default bridge endpoint
// itself (temporary, until a self-hosted token service is public) — this
// needs no configuration at all; override with appcheckProxyUrl or
// disable with appcheckProxyUrl: "":
const clientProxy = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProxyUrl: "https://your-bridge.example/appcheck",
  appcheckProxySecret: process.env.APPCHECK_PROXY_SECRET, // only if the bridge requires it
});
// fallback only: a token file consulted when the bridge yields no token:
const client2 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckFile: "./appcheck.txt",
});
// or, for automatic rotation from a service you control:
const { createHttpAppCheckProvider } = require("locket.js");
const client3 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProvider: createHttpAppCheckProvider({
    url: "https://your-token-service.example/appcheck",
    getIdToken: () => client3.session.idToken,
  }),
});
// or, if you have an Apple DeviceCheck token from a real device:
await client.exchangeDeviceCheckToken("apple-devicecheck-token");
```

A known-expired token is no longer sent: resolution returns `null` (refreshing via the provider when one is set), so endpoints called with `{ requireAppCheck: true }` fail fast with a clear `AppCheckError` instead of a doomed request.

For long-running processes use a provider that fetches a fresh token from a device/token service you control; a static token will expire within the hour. See [App Check tokens](api/client.md#app-check-tokens).

If the message is about authentication instead, the ID token likely expired or was revoked: log in again (see `Token refresh failed` above).

### Requests work for a while, then fail

**Cause:** The process kept an expired session, or the refresh token was revoked.

**Fix:** Catch `AuthenticationError` at the top level, log in again with fresh credentials, and restart the listener. For long-running workers, persist the session to a durable path.

## Inspecting errors

```js
try {
  await client.moments.post({ image: "photo.jpg" });
} catch (error) {
  console.error({
    name: error.name,
    message: error.message,
    statusCode: error.statusCode,
    responseData: error.responseData,
  });
}
```

`statusCode` and `responseData` exist on `LocketAPIError`. Redact tokens and personal data before logging.

## Still stuck?

Open an issue with the [GitHub issue tracker](https://github.com/hmk8386/locket.js/issues) and include:

- Node.js version
- `locket.js` version
- the failing method and a minimal reproduction
- the error class and message
- whether the same account works in the Locket app

Do not include passwords, ID tokens, refresh tokens or full session files.
