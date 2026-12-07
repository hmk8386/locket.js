# SessionManager

`SessionManager` handles Firebase authentication, persisted tokens and automatic refresh. The client exposes an instance as `client.session`.

```js
const { SessionManager } = require("locket.js");

const session = new SessionManager({
  sessionPath: "locket.js_session.json",
});
```

## Constructor

```js
new SessionManager(options)
```

| Option | Default | Description |
|:--|:--|:--|
| `sessionPath` | `"locket.js_session.json"` | Path to the JSON session file |
| `device` | A new `DeviceProfile` | Device profile used for login headers |

The constructor calls `load()` immediately.

## Properties

| Property | Type | Description |
|:--|:--|:--|
| `sessionPath` | `string` | Session file path |
| `device` | `DeviceProfile` | Device profile stored with the session |
| `uid` | `string \| null` | Firebase user ID |
| `email` | `string \| null` | Account email |
| `idToken` | `string \| null` | Firebase ID token |
| `refreshToken` | `string \| null` | Refresh token |
| `expiresAt` | `number` | Expiry time in milliseconds; `0` when unknown |

## Methods

### `load()`

```js
const loaded = session.load();
```

Reads `sessionPath`. Returns `false` when the path is missing, the file cannot be read, or the JSON cannot be parsed. Errors are swallowed.

### `save()`

```js
session.save();
```

Writes the current state to `sessionPath` as indented JSON. Missing parent directories are created. On non-Windows platforms the file is chmodded to `0600`. Write errors are swallowed.

### `login(email, password)`

```js
const data = await session.login("you@example.com", "your-password");
```

Calls Firebase's email/password sign-in endpoint with the device headers. On success, updates `uid`, `email`, `idToken`, `refreshToken` and `expiresAt`, saves the session, and returns the raw Firebase response.

Throws `AuthenticationError` for network errors, non-200 responses, or a missing `idToken`.

### `refresh()`

```js
await session.refresh();
```

Exchanges `refreshToken` for a new ID token. Updates `idToken`, `refreshToken` (when a new one is returned) and `expiresAt`, then saves.

Throws `AuthenticationError` when:

- `refreshToken` is missing
- the request fails
- the response is not successful
- the response has no `id_token`

### `getValidToken()`

```js
const token = await session.getValidToken();
```

Returns `idToken`. If the token is missing, it throws:

```text
Not authenticated! Please call login() first.
```

If the current time is at or past `expiresAt - 60000`, it calls `refresh()` first. This gives a 60-second safety window before expiry.

## Static fields

The class also exposes Firebase endpoint and client identifiers used by the implementation. They are implementation details and not intended as configuration points. Do not rely on them in application code.

## Persistence notes

- The session file contains live credentials. Protect it.
- `load()` and `save()` do not throw on filesystem errors, so verify persistence if your deployment depends on it.
- The saved device profile is reused on the next run.
- There is no `logout()` method. To remove a login, delete the session file while no client is using it.

See [Sessions](authentication/sessions.md) for practical session handling.
