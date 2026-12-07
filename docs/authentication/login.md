# Login

Authentication is handled by `client.login(email, password)`, which delegates to `client.session.login()`.

```js
const client = new LocketClient({ sessionPath: "locket.js_session.json" });

const result = await client.login("you@example.com", "your-password");
```

## What the SDK sends

The login request goes to Firebase Identity Toolkit using the email/password sign-in method. The emulated device headers are included with the request. On success the SDK stores:

- `uid` from Firebase's `localId`
- `email`
- `idToken`
- `refreshToken`
- `expiresAt`, calculated from `expiresIn`

It then saves the session to disk and returns the raw Firebase response.

## Return value

The resolved value is the Firebase sign-in response, not a `LocketClient` instance. Typical fields include:

```js
{
  kind: "identitytoolkit#VerifyPasswordResponse",
  localId: "USER_UID",
  email: "you@example.com",
  idToken: "...",
  refreshToken: "...",
  expiresIn: "3600",
  registered: true
}
```

Do not print the response in production logs; it contains credentials.

## Complete example

```js
const { LocketClient, AuthenticationError } = require("locket.js");

const client = new LocketClient();

async function signIn() {
  const email = process.env.LOCKET_EMAIL;
  const password = process.env.LOCKET_PASSWORD;

  if (!email || !password) {
    throw new Error("Set LOCKET_EMAIL and LOCKET_PASSWORD.");
  }

  try {
    const result = await client.login(email, password);
    console.log("Signed in as", result.email);
    return result;
  } catch (error) {
    if (error instanceof AuthenticationError) {
      console.error("Login failed:", error.message);
    }
    throw error;
  }
}

signIn().catch(console.error);
```

## Errors

`login()` throws `AuthenticationError` for:

- Network failures before a response is received
- Non-200 responses from Firebase
- A successful response that does not contain `idToken`

Example messages:

```text
Login failed: INVALID_PASSWORD
Login failed: EMAIL_NOT_FOUND
Login request failed: fetch failed
Login failed: missing idToken in response
```

Catch `AuthenticationError` separately from `LocketAPIError` so that credential problems can be distinguished from later API failures. See [Errors](api/errors.md).

## Existing sessions

Calling `login()` is not required on every run. When a session file exists, the constructor loads it automatically:

```js
const client = new LocketClient({ sessionPath: "locket.js_session.json" });

if (!client.isAuthenticated()) {
  await client.login(email, password);
}
```

The `isAuthenticated()` check is a presence check for `uid` and `idToken`; token expiry is handled later by `getValidToken()`.

## Unsupported sign-in methods

Only email/password sign-in is implemented. Sign-in methods that do not provide a password to the SDK are not supported by this client.

Next: [Session management](authentication/sessions.md).
