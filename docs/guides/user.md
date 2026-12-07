# User & Profile

The user module is available as `client.user`.

```js
const me = await client.user.getProfile();
```

## Methods

| Method | Signature | Description |
|:--|:--|:--|
| `getProfile` | `getProfile(userUid = null)` | Own profile, or another user by UID |
| `getProfileByUsername` | `getProfileByUsername(username)` | Resolve a `locket.cam/<username>` profile |
| `updateProfile` | `updateProfile(kwargs)` | Low-level profile update payload |
| `updateName` | `updateName(firstName, lastName)` | Change display name |
| `updateBirthdate` | `updateBirthdate(birthdate)` | Set a birthdate (`YYYY-MM-DD`) |
| `updateAvatar` | `updateAvatar(imageOrUrl)` | Upload an image or set an existing URL |
| `uploadAvatar` | `uploadAvatar(filePathOrBytes)` | Convert and upload an avatar, returning its URL |
| `syncClientData` | `syncClientData(options)` | Sync app version and push settings |
| `setNotificationToken` | `setNotificationToken(options)` | Register or fake an FCM token |

## Reading profiles

```js
// Your own profile
const me = await client.user.getProfile();
console.log(me.first_name, me.last_name, me.username);

// Another account
const friend = await client.user.getProfile("TARGET_USER_UID");
```

When called without a UID, `getProfile()` also attempts a Firebase user lookup to fill in `email` and `profile_picture_url` when available. That lookup failure is ignored, so the profile call still succeeds without those fields.

Profile field names come from the Locket backend. Common fields include `uid`, `first_name`, `last_name`, `username`, `profile_picture_url` and `birthdate`.

## Looking up a username

```js
const profile = await client.user.getProfileByUsername("friend_username");
```

The SDK resolves the username's invite link on `locket.cam`, then asks the Locket API for the user behind that invite token. If the username cannot be resolved, the method returns:

```js
{ error: "User not found or unable to resolve username link" }
```

Check for `profile.uid` before using the result.

## Updating names and birthdates

```js
await client.user.updateName("Lam", "Dev");
await client.user.updateBirthdate("2006-04-21");
```

`updateName()` and `updateBirthdate()` are thin wrappers around `updateProfile()`:

```js
await client.user.updateProfile({
  first_name: "Lam",
  last_name: "Dev",
});
```

`updateProfile()` sends the object you provide to the `changeProfileInfo` endpoint. Only send fields you intend to change.

## Updating an avatar

```js
// Local file or Buffer
await client.user.updateAvatar("avatar.jpg");

// Existing image URL
await client.user.updateAvatar("https://example.com/avatar.png");
```

If the argument is a string beginning with `http`, it is used directly. Otherwise the image is uploaded first:

- `uploadAvatar()` reads the file or bytes, converts the image to WebP when `sharp` is available, and uploads it to Firebase Storage under the user's `profile_pic.webp` object.
- The returned download URL is written to the Firebase user record and the refreshed tokens are stored in the session.

`updateAvatar()` resolves to:

```js
{
  status: 200,
  profile_picture_url: "https://firebasestorage.googleapis.com/...",
  user: { /* Firebase update response */ }
}
```

On a non-200 response it resolves to `{ status, profile_picture_url, error }` instead of throwing. An upload failure throws a plain `Error`.

## Client data and notifications

```js
await client.user.syncClientData({
  pushNotifications: true,
  autoSync: true,
});

await client.user.setNotificationToken({
  fcmToken: process.env.FCM_TOKEN,
  autoFake: false,
});
```

`syncClientData()` options:

| Option | Default | Description |
|:--|:--|:--|
| `pushNotifications` | `true` | Value sent as `push_notifications_enabled` |
| `autoSync` | `true` | Include the current app version in `ios_version` |
| `extraData` | `null` | Extra fields merged into `client_data` |

`setNotificationToken()` options:

| Option | Default | Description |
|:--|:--|:--|
| `fcmToken` | `null` | Token to register |
| `autoFake` | `true` | Generate a placeholder token when no real token is supplied |

When `autoFake` is `true` and no `fcmToken` is provided, the SDK generates a token based on the installation ID. Set `autoFake: false` for a real notification integration.

These methods return the Locket API result. Their exact response shape is backend-defined.
