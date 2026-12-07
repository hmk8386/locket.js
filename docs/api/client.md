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
| Device fields | - | Fields such as `modelName`, `hardwareModel`, `iosVersion`, `appVersion`, `buildNumber`, `installationId` |

When `device` is omitted, the client creates a profile. Passing any additional device field also causes a custom profile to be constructed with `autoEmulate` and those fields.

## Properties

| Property | Type | Description |
|:--|:--|:--|
| `device` | `DeviceProfile` | Headers, User-Agent and analytics |
| `session` | `SessionManager` | Tokens, login state and persistence |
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
- wraps the payload as `{ data: { ...payload, analytics: device.analyticsData } }`
- sends `POST` as JSON

The response is unwrapped: if the JSON contains `result`, that value is returned; otherwise the full JSON body is returned.

`postApi()` throws `LocketAPIError` when:

- the network request fails (`statusCode` is `null`)
- the HTTP response is not successful
- the response body contains `error` or `errors`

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
