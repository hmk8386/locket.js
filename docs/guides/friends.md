# Friends

Friend methods are available as `client.friends`.

```js
const friends = await client.friends.getAllFriends();
```

## Reading friends and groups

### All friends

```js
const friends = await client.friends.getAllFriends();
```

The SDK reads the `friends` subcollection for the signed-in user from Firestore, then fetches a profile for each UID. If an individual profile lookup fails, that entry is returned as `{ uid: "..." }`. If the top-level Firestore request fails, the method returns an empty array.

### Groups

```js
const groups = await client.friends.getGroupsAndFriends();
```

Returns the API's `getGroupsState` data, containing groups and their members.

### Friend requests

```js
const requests = await client.friends.getFriendRequests();

console.log(requests.incoming);
console.log(requests.outgoing);
```

Returns `{ incoming: [], outgoing: [] }`. Requests are read from Firestore and enriched with profiles. A failed profile lookup again falls back to `{ uid }`.

## Resolving usernames and invite tokens

```js
const token = await client.friends.resolveInviteTokenFromUsername("friend_username");
const user = await client.friends.fetchUserByInviteToken(token);
```

- `resolveInviteTokenFromUsername()` loads `https://locket.cam/<username>` and extracts the invite token from the returned HTML. It returns `null` when nothing matches or the request fails.
- `fetchUserByInviteToken()` calls `fetchUserForInviteToken` and returns the `data` field when present.

## Sending and accepting requests

### By username

```js
await client.friends.sendRequestByUsername("friend_username");
```

This resolves the invite token, fetches the user, and sends a request by UID. If that path fails, it tries `client.user.getProfileByUsername()` as a fallback. If no UID can be found, it throws:

```text
User not found for username: friend_username
```

### By UID

```js
await client.friends.sendRequest("TARGET_USER_UID");
```

The optional second argument controls the request source and defaults to `"inviteCardPopup"`:

```js
await client.friends.sendRequest("TARGET_USER_UID", "profile");
```

### Accept a request

```js
await client.friends.acceptRequest("REQUESTER_UID");
```

The payload includes the current app version as `ios_version`.

## Removing, blocking and unblocking

```js
await client.friends.remove("TARGET_USER_UID");
await client.friends.block("TARGET_USER_UID");
await client.friends.unblock("TARGET_USER_UID");
```

These methods also accept a username or an `@username`:

```js
await client.friends.remove("@friend_username");
```

Leading `@` characters are stripped. A 28-character mixed alphanumeric value is treated as a UID; other values are resolved through the username invite flow before the action is sent.

## Suggested friends

```js
const suggestions = await client.friends.suggestFriends([
  // contact objects forwarded to the Locket API
]);
```

`phoneContacts` is optional and defaults to an empty array. The SDK forwards the array as `contacts` without validating its schema, so use the shape expected by the private API.

## App Check token (401 on friend mutations)

Sending, accepting, removing or blocking goes through `postApi("sendFriendRequest", …)` and the equivalent mutation endpoints. Those calls can be rejected with `401` ("Firebase App Check token is invalid") when no valid `X-Firebase-AppCheck` token is sent, even though listing friends — which reads Firestore directly — still works. App Check tokens expire after about an hour and cannot be generated in pure Node.js; they must come from a real iOS device's DeviceCheck/App Attest attestation, directly or via a token service you control.

```js
// Fresh token captured from the official iOS app, refreshed by your own service:
const client = new LocketClient({
  sessionPath: "locket.js_session.json",
  appcheckProvider: async () => process.env.LOCKET_APPCHECK_TOKEN,
});

await client.friends.sendRequest("TARGET_USER_UID");
```

Check the token state any time with `client.getAppCheckStatus()`; a rejected mutation now surfaces as an `AppCheckError` with a `code` (`missing` / `expired` / `invalid`) and `postApi()` retries once with a refreshed token first. By default the SDK always fetches fresh tokens from its bridge endpoint, so no manual token handling is needed; a token file (`appcheckFile: "./appcheck.txt"`) is only a fallback when the bridge yields none, and your own endpoint (`createHttpAppCheckProvider`) can replace the bridge entirely.

See [App Check tokens](../api/client.md#app-check-tokens) and troubleshooting for details.

## Error behaviour

The friend list and request methods intentionally swallow many Firestore failures and fall back to empty arrays or partial profiles. This keeps listing operations usable when one lookup fails, but it also means an empty result is not always proof that the account has no friends. Log the underlying data you need at the application level if exact diagnostics matter.

Friend mutation methods are not wrapped in those fallbacks and surface API errors, typically as `LocketAPIError`.
