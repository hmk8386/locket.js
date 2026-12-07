# Methods

Complete method catalogue for the feature modules. Methods return Promises unless marked otherwise. Return types marked as **API result** are backend-defined and are not normalised beyond the unwrapping described in [LocketClient](api/client.md).

## LocketClient

| Method | Returns |
|:--|:--|
| `new LocketClient(options)` | Client instance |
| `isAuthenticated()` | `boolean` |
| `login(email, password)` | Firebase sign-in response |
| `setDevice(options)` | `void` |
| `postApi(endpoint, payload?, options?)` | Unwrapped API result |

## `client.user`

| Method | Returns |
|:--|:--|
| `getProfile(userUid = null)` | Profile object |
| `getProfileByUsername(username)` | Profile object or `{ error }` |
| `updateProfile(kwargs)` | API result |
| `updateName(firstName, lastName)` | API result |
| `updateBirthdate(birthdate)` | API result |
| `updateAvatar(imageOrUrl)` | `{ status, profile_picture_url, user }` or `{ status, profile_picture_url, error }` |
| `uploadAvatar(filePathOrBytes)` | Avatar download URL |
| `syncClientData(options?)` | API result |
| `setNotificationToken(options?)` | API result |

Options:

```js
syncClientData({ pushNotifications: true, autoSync: true, extraData: null })
setNotificationToken({ fcmToken: null, autoFake: true })
```

## `client.moments`

| Method | Returns |
|:--|:--|
| `post(options)` | Moment API result |
| `getLatest()` | Feed array |
| `getMoments({ filteredByUserId, limit, pageToken })` | `{ moments, nextPageToken }` |
| `getAllMyMoments({ limit, startDate, endDate })` | Moment array |
| `getSharedMomentsByUsername(username, limit?)` | Moment array |
| `getSharedMomentsByUser(userUid, limit?)` | Moment array |
| `getViews(momentUid)` | View data with `reactions` added |
| `react(momentUid, reaction = "❤️", fromMemory = false)` | API result |
| `comment(momentUid, receiverUid, text, fromMemory = false)` | API result |
| `markAsViewed(momentUid)` | API result |
| `delete(momentUid)` | API result |
| `getFilters()` | Filter data |
| `getRollcallPosts(weekOfYear?, year?, source = "banner")` | Rollcall data |
| `uploadImage(filePathOrBytes, contentType = "image/webp")` | Image download URL |
| `uploadVideo(videoPathOrBytes, options?)` | Video download URL |
| `optimizeVideo(videoInput, options?)` | Encoded video `Buffer` |
| `extractThumbnail(videoInput, timestampSec = 1.0)` | WebP `Buffer` |
| `buildOverlay(options?)` | Overlay object *(synchronous)* |
| `recordPostedMoment(momentData)` | `void` *(synchronous)* |

`post()` options:

```js
{
  image, caption, video, noteType, icon, colors, textColor,
  isPrivate, recipients, autoCompress, priority, progressCallback
}
```

`getMoments()` clamps `limit` to a maximum of 100. The default is 20.

## `client.friends`

| Method | Returns |
|:--|:--|
| `getGroupsAndFriends()` | Groups state data |
| `getAllFriends()` | Profile array |
| `getFriendRequests()` | `{ incoming, outgoing }` |
| `resolveInviteTokenFromUsername(username)` | Invite token string or `null` |
| `fetchUserByInviteToken(inviteToken)` | User data |
| `sendRequest(userUid, source = "inviteCardPopup")` | API result |
| `sendRequestByUsername(username)` | API result |
| `acceptRequest(userUid)` | API result |
| `remove(userOrUid)` | API result |
| `block(userOrUid)` | API result |
| `unblock(userOrUid)` | API result |
| `suggestFriends(phoneContacts = null)` | Suggestions |

## `client.chat`

| Method | Returns |
|:--|:--|
| `getConversations()` | Conversation array |
| `getMessages({ otherUserId, conversationId, fetchServer })` | Message array |
| `fetchMessagesFromServer({ otherUserId, conversationId })` | Message array |
| `sendMessage({ receiverUid, text, momentUid })` | API result with `msg_id` / `client_token` |
| `sendMoment(receiverUid, momentUid, text = null)` | API result |
| `deleteMessage(conversationUid, messageUid, validateOwnership = true)` | API result |
| `sendReaction(conversationId, messageId, emoji, validateReceiver = true)` | API result |
| `removeReaction(conversationId, messageId)` | API result |
| `markAsRead({ conversationUid, otherUserId, sendReadReceipt })` | API result |
| `recordMessage(options)` | History entry *(synchronous)* |
| `listenRealtime(otherUserId, onMessage, options?)` | Controller object |

Static helper:

```js
ChatModule.getSupportedReactions(); // copy of the 10-emoji palette
```

`listenRealtime()` options:

```js
{
  autoReconnect: true,
  maxReconnects: 10,
  reconnectDelayMs: 2000
}
```

## Session and device

`client.session` and `client.device` are documented separately:

- [SessionManager](api/session.md)
- [DeviceProfile](api/device.md)

## Internal-style helpers

Some Firestore parsing and cursor helpers are available on the moment module prototype (`encodeQueryCursor`, `decodeQueryCursor`, `getDocDateValue`, `parseFirestoreValue`). They exist to support pagination and response parsing. They are not a stable public interface and should not be used by applications.
