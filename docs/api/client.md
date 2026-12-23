# LocketClient

The main entry point is `LocketClient`.

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({ sessionPath: "locket.js_session.json" });
```

## Constructor

```js
new LocketClient(options)
```

| Option | Default | Description |
|:--|:--|:--|
| `sessionPath` | `"locket.js_session.json"` | Session JSON path; loaded on construction |
| `device` | `null` | A `DeviceProfile` instance to use |
| `autoEmulate` | `true` | Use the built-in iPhone presets |
| `appcheckToken` / `appCheckToken` | `null` | Static Firebase App Check token. An explicitly passed token wins over a token persisted in a previous session file |
| `appcheckProvider` / `appCheckProvider` | `null` | Async (or sync) function returning a fresh App Check token; see [App Check tokens](#app-check-tokens) |
| `appcheckFile` | `null` | Fallback only: path to a text file containing the current App Check token. It is consulted only when the bridge/provider yields no token; the file is re-read on each fallback use (see `createFileAppCheckProvider`) |
| `appcheckProxyUrl` / `appCheckProxyUrl` | hosted bridge endpoint (`DEFAULT_APPCHECK_PROXY_URL`) | URL of a bridge endpoint returning `{ token }` / `{ data: { token } }`. When no explicit provider/file is configured, the SDK fetches fresh tokens from it automatically, sending the current Firebase ID token as `Bearer` — callers never handle a token by hand. Pass `""` to disable the default and stay manual |
| `appcheckProxySecret` / `appCheckProxySecret` | `null` | Optional shared secret sent as `x-proxy-secret` to `appcheckProxyUrl` |
| `checkForUpdates` / `updateCheck` | `true` | Background check against the npm registry on construction; when a newer version than the installed one exists, a single reminder line is printed to stderr (once per process). Set `false` to disable, or use env `LOCKET_NO_UPDATE_CHECK=1` |
| Device fields | - | Fields such as `modelName`, `hardwareModel`, `iosVersion`, `appVersion`, `buildNumber`, `installationId` |

When `device` is omitted, the client creates a profile. Passing any additional device field also causes a custom profile to be constructed with `autoEmulate` and those fields.

## Properties

| Property | Type | Description |
|:--|:--|:--|
| `device` | `DeviceProfile` | Headers, User-Agent and analytics |
| `session` | `SessionManager` | Tokens, login state and persistence |
| `appcheck` | `AppCheckManager` | App Check token resolution, caching and DeviceCheck exchange |
| `user` | `UserModule` | Profile and account settings |
| `moments` | `MomentsModule` | Moments, feeds and media |
| `friends` | `FriendsModule` | Friends, requests and groups |
| `chat` | `ChatModule` | Conversations and messages |

Static property:

| Property | Value |
|:--|:--|
| `LocketClient.API_BASE` | `"https://api.locketcamera.com"` |

## Methods

### `checkForUpdates()`

```js
const latest = await client.checkForUpdates(); // e.g. "0.0.8", or null
```

Checks the npm registry for a newer `locket.js` than the installed version. This also runs automatically in the background when a client is constructed (unless disabled via the `checkForUpdates: false` option or the `LOCKET_NO_UPDATE_CHECK=1` env var). When a newer version exists, exactly one line is printed to stderr per process, e.g.:

```text
[locket.js] Update available: 0.0.7 -> 0.0.8. Run "npm install locket.js@latest" to get the latest features and fixes.
```

Network failures are ignored silently, and the registry is queried at most once per process. The standalone helpers `checkForUpdate()`, `compareVersions()` and `UPDATE_CHECK_URL` are exported from the package.

### `isAuthenticated()`

```js
client.isAuthenticated();
```

Returns `true` when the session has both `idToken` and `uid`. It does not check token expiry.

### `login(email, password)`

```js
await client.login("you@example.com", "your-password");
```

Delegates to `session.login()`, persists the session and resolves to the Firebase sign-in response. Throws `AuthenticationError` on failure.

### `setDevice(options)`

```js
client.setDevice({ autoEmulate: true });

client.setDevice({
  autoEmulate: false,
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
});
```

Updates the device profile and saves the session. Accepts device option fields, not a `DeviceProfile` instance.

### App Check tokens

Some endpoints, notably friend mutations such as `sendFriendRequest`, are rejected with `401` when the `X-Firebase-AppCheck` header is missing, expired or invalid. App Check tokens are short-lived (about one hour) and cannot be minted by pure Node.js code: Firebase only issues one from an Apple DeviceCheck/App Attest attestation produced on a real iOS device (or a service backed by one). By default the SDK therefore fetches fresh tokens from its bridge endpoint, so most users never handle a token at all. That bridge is temporarily not open-sourced: getting it working took considerable reverse-engineering effort against undocumented APIs, so its source is not public yet — it may be published at some point in the future, but not right now. Everything on the SDK side works the same with your own endpoint.

`AppCheckManager` (`client.appcheck`) resolves a token in this order: provider result (cached until its JWT `exp`, with a 60s safety skew), cached exchanged token, then the static token. `postApi()` sends the resolved token as `X-Firebase-AppCheck`, overriding the static `device.appcheckToken` header when a fresher token is available.

```js
// 1. Static token captured from a request made by the official iOS app.
//    Pass a fresh one each run; it wins over any token saved in the session file.
const client = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckToken: process.env.LOCKET_APPCHECK_TOKEN,
});

// 2. Provider: called (and cached) whenever a fresh token is needed.
//    Return a string, or { token, ttl } / { token, expiresIn } / { token, expiresAt }.
const client2 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProvider: async () => {
    const res = await fetch("https://your-token-service.example/appcheck");
    return res.json(); // { token: "eyJ...", ttl: "3600s" }
  },
});

// 3. Exchange an Apple DeviceCheck token obtained on a real iOS device.
const { token } = await client.exchangeDeviceCheckToken("apple-devicecheck-token");

// 4. Proxy/bridge URL — the default and primary source. On by default via
//    the hosted bridge endpoint (DEFAULT_APPCHECK_PROXY_URL); the SDK sends
//    your Firebase ID token automatically and refreshes on expiry.
//    Override the URL, or pass "" to disable it.
const client5 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProxyUrl: "https://your-bridge.example/appcheck",
  appcheckProxySecret: process.env.APPCHECK_PROXY_SECRET, // optional
});

// 5. Token file — fallback only, consulted when the bridge yields no token.
const { createFileAppCheckProvider, createHttpAppCheckProvider } = require("locket.js");
const client3 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckFile: "./appcheck.txt", // shorthand for createFileAppCheckProvider("./appcheck.txt")
});

// 6. Your own token endpoint (e.g. a self-hosted service backed by a real
//    device). No hosted third-party App Check service is required.
const client4 = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProvider: createHttpAppCheckProvider({
    url: "https://your-token-service.example/appcheck",
    getIdToken: () => client4.session.idToken,
  }),
});
```

Token status and expiry: `client.getAppCheckStatus()` (also `client.appcheck.getStatus()` / `isExpired()`) reports `{ status, expiresAt, expiresInMs, hasProvider }` without any network call, where `status` is `"missing"`, `"expired"`, `"expiring"` (within the 60s safety skew), `"valid"`, or `"unknown"` (opaque token with no readable JWT `exp`). A known-expired JWT is never sent: `getToken()` refreshes it via the provider when one is configured and otherwise returns `null`. The helpers `decodeTokenExpiry(token)` and `isTokenExpired(token)` are exported for standalone checks.

When the server rejects a request over App Check, `postApi()` refreshes the token once (`forceRefresh`) and retries a single time if a different token comes back. If it still fails — or no token is available — it throws `AppCheckError` (a `LocketAPIError` subclass with a `code` of `"missing"`, `"expired"` or `"invalid"`) whose message states the cause and how to fix it, instead of an opaque 401/403. Pass `{ requireAppCheck: true }` to `postApi()` to fail fast with that same error before sending a request that would be rejected anyway.

Methods:

| Method | Description |
| :--- | :--- |
| `getAppCheckToken(forceRefresh)` | Resolve the current token, or `null` when none is configured or the known token is expired. `forceRefresh: true` bypasses the provider cache |
| `getAppCheckStatus()` | `{ status, token, expiresAt, expiresInMs, hasProvider }` for the current token — `missing` / `expired` / `expiring` / `valid` / `unknown`; no network or provider call |
| `setAppCheckToken(token)` | Set the static token on the device profile, the manager and the saved session |
| `setAppCheckProvider(provider)` | Set or replace the token provider (not persisted; functions cannot be serialised) |
| `setAppCheckProxy(proxyUrl, options)` | Point the client at a bridge endpoint (`{ secret, headers, timeoutMs }`); pass `null` to clear. Same as the `appcheckProxyUrl` constructor option |
| `exchangeDeviceCheckToken(deviceToken, options)` | POST the DeviceCheck token to Firebase `exchangeDeviceCheckToken` for `locket-4252a`, cache and persist the issued App Check token |

`AppCheckManager` is also exported from the package for standalone use.

### `postApi(endpoint, payload, options)`

```js
const result = await client.postApi("someEndpoint", {
  some_field: "value",
});
```

Low-level authenticated POST to a Locket API endpoint.

| Parameter | Default | Description |
|:--|:--|:--|
| `endpoint` | - | Path appended to `API_BASE` |
| `payload` | `null` | Object placed inside the request's `data` field |
| `options.timeoutMs` | `30000` | Request timeout in milliseconds |
| `options.requireAppCheck` | `false` | When `true`, throw `AppCheckError` before sending if no usable App Check token is available |

The request:

- gets a valid token from `session.getValidToken()`
- includes the device's default headers and an `Authorization: Bearer` header
- when an App Check token is available from `appcheck` (provider, exchanged or static), sends it as `X-Firebase-AppCheck`, overriding the static device header
- wraps the payload as `{ data: { ...payload, analytics: device.analyticsData } }`
- sends `POST` as JSON

The response is unwrapped: if the JSON contains `result`, that value is returned; otherwise the full JSON body is returned.

`postApi()` throws `LocketAPIError` when:

- the network request fails (`statusCode` is `null`)
- the HTTP response is not successful
- the response body contains `error` or `errors`
- the unwrapped `result` contains `errors`, or a numeric `status` of 400 or above (Locket often reports failures such as an invalid App Check token this way over HTTP 200; the thrown `LocketAPIError.statusCode` then comes from `result.status` and `error.responseData` holds the full body)

Use this method only for endpoints that the SDK does not already wrap. Prefer the feature modules for normal usage.

## Example

```js
const { LocketClient, AuthenticationError } = require("locket.js");

const client = new LocketClient({
  sessionPath: ".locket/session.json",
});

async function main() {
  if (!client.isAuthenticated()) {
    await client.login(process.env.LOCKET_EMAIL, process.env.LOCKET_PASSWORD);
  }

  const me = await client.user.getProfile();
  console.log("UID:", client.session.uid);
  console.log("Name:", me.first_name);
}

main().catch((error) => {
  if (error instanceof AuthenticationError) {
    console.error("Sign-in failed:", error.message);
    return;
  }
  console.error(error);
});
```
