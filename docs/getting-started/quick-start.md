# Quick Start

This guide signs in, reads your profile and posts a photo moment.

## 1. Create the client

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({
  sessionPath: "locket.js_session.json",
});
```

The constructor creates the four feature modules and loads an existing session from `sessionPath` when the file exists.

## 2. Sign in

```js
if (!client.isAuthenticated()) {
  await client.login(process.env.LOCKET_EMAIL, process.env.LOCKET_PASSWORD);
}
```

`isAuthenticated()` only checks whether a `uid` and `idToken` are present. It does not check whether the token has expired; the SDK refreshes the token when a request needs it.

## 3. Read your profile

```js
const profile = await client.user.getProfile();
console.log(profile.first_name, profile.last_name, profile.username);
```

When no UID is passed, `getProfile()` returns the signed-in account. It also attempts a Firebase user lookup to fill in `email` and `profile_picture_url` when those values are available.

## 4. Post a photo moment

```js
const moment = await client.moments.post({
  image: "snapshot.jpg",
  caption: "Posted with locket.js",
  isPrivate: false,
});

console.log(moment.canonical_uid || moment.id);
```

`image` accepts a local file path, a `Buffer`, or an HTTP(S) URL. The SDK converts the image to WebP with `sharp` and uploads it through Firebase Storage before calling `postMomentV2`.

## Complete script

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({
  sessionPath: "locket.js_session.json",
});

async function main() {
  if (!client.isAuthenticated()) {
    const email = process.env.LOCKET_EMAIL;
    const password = process.env.LOCKET_PASSWORD;

    if (!email || !password) {
      throw new Error("Set LOCKET_EMAIL and LOCKET_PASSWORD first.");
    }

    await client.login(email, password);
  }

  const profile = await client.user.getProfile();
  console.log(`Signed in as ${profile.first_name} ${profile.last_name}`);

  const moment = await client.moments.post({
    image: "snapshot.jpg",
    caption: "Posted with locket.js",
  });

  console.log("Posted moment:", moment.canonical_uid || moment.id);
}

main().catch(console.error);
```

Run it with environment variables set:

```bash
# macOS / Linux
LOCKET_EMAIL="you@example.com" LOCKET_PASSWORD="your-password" node index.js
```

```powershell
# Windows PowerShell
$env:LOCKET_EMAIL="you@example.com"
$env:LOCKET_PASSWORD="your-password"
node index.js
```

## What happens on disk

After the first successful login, the session file contains the Firebase tokens and the device profile. Treat it like a password:

```json
{
  "uid": "...",
  "email": "you@example.com",
  "idToken": "...",
  "refreshToken": "...",
  "expiresAt": 1760000000000,
  "device": {
    "auto_emulate": true,
    "installation_id": "...",
    "bundle_id": "com.locket.Locket"
  }
}
```

On non-Windows platforms the file is written with mode `0600`. Add it to `.gitignore` anyway.

## Next steps

- [Login details](authentication/login.md)
- [Session lifecycle](authentication/sessions.md)
- [Posting moments](guides/moments.md)
- [Media uploads](guides/media.md)
- [Chat](guides/chat.md)
