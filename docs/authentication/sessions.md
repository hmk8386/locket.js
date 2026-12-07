# Session Management

`SessionManager` owns Firebase credentials, token refresh and the on-disk session file. Access it as `client.session`.

## Creating a session manager

The client creates one for you:

```js
const client = new LocketClient({
  sessionPath: "locket.js_session.json",
});
```

You can also construct one directly:

```js
const { DeviceProfile, SessionManager } = require("locket.js");

const device = new DeviceProfile({ autoEmulate: true });
const session = new SessionManager({
  sessionPath: "locket.js_session.json",
  device,
});

session.load();
```

## Session state

| Property | Description |
|:--|:--|
| `sessionPath` | Path to the JSON session file |
| `device` | The `DeviceProfile` used for requests |
| `uid` | Firebase user ID |
| `email` | Account email |
| `idToken` | Current Firebase ID token |
| `refreshToken` | Token used to renew the ID token |
| `expiresAt` | Expiry timestamp in milliseconds since the Unix epoch |

## File format

`save()` writes a JSON document like this:

```json
{
  "uid": "USER_UID",
  "email": "you@example.com",
  "idToken": "eyJ...",
  "refreshToken": "AMf...",
  "expiresAt": 1760000000000,
  "device": {
    "auto_emulate": true,
    "installation_id": "abc123",
    "bundle_id": "com.locket.Locket",
    "app_version": "2.68.0",
    "build_number": "2523",
    "model_info": {
      "name": "iPhone 15 Pro",
      "model": "iPhone16,1",
      "hw": "hw/iPhone16_1",
      "ios": "18.1.0"
    }
  }
}
```

The device profile is stored with the session so that the same client identity is reused on the next run.

## Loading and saving

```js
session.load(); // true when a file was read successfully
session.save(); // writes the current state
```

- `load()` returns `false` when the file does not exist or cannot be parsed. It does not throw.
- `save()` creates missing parent directories and writes the file with mode `0600` on non-Windows platforms.
- Write errors inside `save()` are swallowed. If session persistence is critical, verify that the file appears after login.

The stock session file is not encrypted. Protect it with filesystem permissions and never commit it.

## Token refresh

```js
await session.refresh();
```

`refresh()` exchanges the stored refresh token for a new ID token and updates `expiresAt`. It throws `AuthenticationError` when:

- no refresh token is stored
- the refresh request fails
- the response does not contain `id_token`

Normally you do not call it manually. `getValidToken()` refreshes automatically when the token is within 60 seconds of expiry:

```js
const token = await session.getValidToken();
```

`getValidToken()` throws `AuthenticationError("Not authenticated! Please call login() first.")` when no ID token is present.

## Checking authentication

```js
if (client.isAuthenticated()) {
  console.log("UID:", client.session.uid);
}
```

`client.isAuthenticated()` returns `true` when both `session.idToken` and `session.uid` are set. It does not validate the token or its expiry.

## Signing out

There is no `logout()` method. To remove a stored login:

1. Stop the process using the client.
2. Delete the session file.
3. Create a new client the next time you need to sign in.

```bash
rm locket.js_session.json
```

Deleting the file while a client is still running does not clear the tokens already held in memory.

## Custom session locations

Choose a path outside the repository for long-running bots:

```js
const path = require("path");
const os = require("os");

const client = new LocketClient({
  sessionPath: path.join(os.homedir(), ".locket", "session.json"),
});
```

The SDK creates the `.locket` directory when saving. On shared servers, restrict access to that directory.

The chat and moment caches are written next to the session file (`chat_history.json` and `my_moments_<uid>.json`). See [Advanced Usage](advanced.md) for details.
