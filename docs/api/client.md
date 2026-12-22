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

Some endpoints, notably friend mutations such as `sendFriendRequest`, are rejected with `401` when the `X-Firebase-AppCheck` header is missing, expired or invalid. App Check tokens are short-lived (about one hour) and cannot be minted by pure Node.js code: Firebase only issues one from an Apple DeviceCheck/App Attest attestation produced on a real iOS device (or a service backed by one). Copying a token out of an example, such as the one hard-coded in the `Client-Locket-Dio` backend, does not work for long — that token expired in 2024.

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
```

Methods:

| Method | Description |
| :--- | :--- |
| `getAppCheckToken(forceRefresh)` | Resolve the current token, or `null` when none is configured. `forceRefresh: true` bypasses the provider cache |
| `setAppCheckToken(token)` | Set the static token on the device profile, the manager and the saved session |
| `setAppCheckProvider(provider)` | Set or replace the token provider (not persisted; functions cannot be serialised) |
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
