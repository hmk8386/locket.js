# Introduction

> An unofficial, reverse-engineered Node.js SDK for the private Locket Camera backend.

`locket.js` lets a Node.js application use a Locket account programmatically: authenticate, post moments, read feeds, manage friends, send chat messages and upload media. It communicates with the same private endpoints as the Locket iOS app and includes an iPhone device profile for those requests.

> **Unofficial project.** Locket Camera does not publish a third-party API. This SDK is reverse-engineered, is not affiliated with or endorsed by Locket Camera, Inc., and may stop working when the private API changes. Use it responsibly and respect the platform's terms of service.

## What it does

The package is organised into four feature modules, all available from a single client:

| Module | Purpose |
|:--|:--|
| `client.user` | Profile lookup and updates, avatars, client data, notification tokens |
| `client.moments` | Photo and video moments, feeds, pagination, views, reactions, comments |
| `client.friends` | Friends, groups, requests, username lookup, blocking |
| `client.chat` | Conversations, messages, reactions, read receipts, real-time WebSocket events |

Authentication and device emulation sit beside those modules as `client.session` and `client.device`. The package also exports the error classes, `NoteType` caption presets and `ReactionEmoji` values.

## What it does not do

- It does not expose an official or stable Locket API.
- It does not provide a browser OAuth flow. The implemented login is email and password through Firebase.
- It does not guarantee delivery, rate limits or long-term endpoint compatibility.
- It does not replace the Locket app for account recovery, policy acceptance or features that require the official client.

## Requirements at a glance

- Node.js **18 or newer**
- A Locket account that can sign in with email and password
- Network access to Locket, Firebase and Firestore endpoints
- Optional FFmpeg for video compression and thumbnail extraction

See [Requirements](getting-started/requirements.md) for the full list.

## First script

```js
const { LocketClient } = require("locket.js");

const client = new LocketClient({ sessionPath: "locket.js_session.json" });

async function main() {
  if (!client.isAuthenticated()) {
    await client.login(process.env.LOCKET_EMAIL, process.env.LOCKET_PASSWORD);
  }

  const profile = await client.user.getProfile();
  console.log(`Signed in as ${profile.first_name} ${profile.last_name}`);

  const moment = await client.moments.post({
    image: "snapshot.jpg",
    caption: "Posted with locket.js",
  });

  console.log("Moment:", moment.canonical_uid || moment.id);
}

main().catch(console.error);
```

The first login writes a session file containing tokens and the emulated device profile. Later runs reuse that file and skip the login request.

## Where to go next

- [Install the package](getting-started/installation.md)
- [Run the quick start](getting-started/quick-start.md)
- [Understand login and sessions](authentication/login.md)
- [Browse the API reference](api/client.md)

## Status

The package is pre-1.0 (`0.0.x`). Method names and return shapes may change between minor releases while the private backend is being mapped. Check the [GitHub repository](https://github.com/hmk8386/locket.js) for the current source and release notes.

Licensed under the [PolyForm Noncommercial License 1.0.0](https://github.com/hmk8386/locket.js/blob/main/LICENSE).
