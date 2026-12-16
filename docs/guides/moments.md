# Moments

Moment methods are available as `client.moments`. They cover photo and video publishing, feeds, pagination and interactions.

```js
const { NoteType } = require("locket.js");

await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.MUSIC,
});
```

## Publishing a moment

```js
await client.moments.post(options)
```

| Option | Default | Description |
|:--|:--|:--|
| `image` | `null` | Local path, `Buffer`, or HTTP(S) URL |
| `video` | `null` | Local path, `Buffer`, or HTTP(S) URL |
| `caption` | `""` | Overlay text, or a plain caption when no overlay is built |
| `noteType` | `NoteType.STANDARD` | Caption preset key |
| `icon` | `null` | Emoji or icon added to the overlay |
| `colors` | `null` | Gradient color array, for example `["#FF416C", "#8A2387"]` |
| `textColor` | `null` | Overlay text color; defaults to `#FFFFFFE6` |
| `isPrivate` | `false` | Send only to yourself |
| `recipients` | `null` | Array of recipient UIDs; `null` means all friends |
| `autoCompress` | `true` | Compress videos that exceed the size limit |
| `priority` | `"balanced"` | Video compression priority |
| `progressCallback` | `null` | Receives `(percent, message)` during compression |

### Image moment

```js
const moment = await client.moments.post({
  image: "photo.jpg",
  caption: "Weekend coffee",
  icon: "☕",
  colors: ["#FF512F", "#DD2476"],
  textColor: "#FFFFFFE6",
});
```

Images are converted to WebP and uploaded through the Firebase Storage resumable upload protocol before the moment is created.

### Preset caption

`NoteType` values map to entries in `caption_presets.json`. A preset supplies text, gradient colors, text color and an optional icon.

```js
await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.GOOD_MORNING,
});
```

See [Types & Constants](api/types.md) for the commonly used values.

### Private moment

```js
await client.moments.post({
  image: "photo.jpg",
  isPrivate: true,
});
```

This sets `sent_to_self_only: true` and `sent_to_all: false`.

### Send to specific friends

```js
await client.moments.post({
  image: "photo.jpg",
  recipients: ["FRIEND_UID_1", "FRIEND_UID_2"],
});
```

When `recipients` is an array (including an empty one), `sent_to_all` is `false`. Pass `null` (the default) to send to all friends, unless `isPrivate` is set.

### Video moment

```js
await client.moments.post({
  video: "clip.mp4",
  caption: "Behind the scenes",
});
```

If no image is supplied, the SDK extracts a thumbnail from the video. Videos at or above **6 MiB (6,291,456 bytes)** are compressed by default. See [Media](guides/media.md).

## Reading feeds and history

### Latest feed

```js
const feed = await client.moments.getLatest();
```

Calls `getLatestMomentV2` with missed-moment counting enabled.

### Paginated history

```js
const page1 = await client.moments.getMoments({ limit: 20 });

console.log(page1.moments);
console.log(page1.nextPageToken);

const page2 = await client.moments.getMoments({
  limit: 20,
  pageToken: page1.nextPageToken,
});
```

`getMoments()` returns `{ moments, nextPageToken }`. The limit is clamped between 1 and 100 and defaults to 20. `nextPageToken` is `null` when no further page is available.

Filter by a user UID:

```js
const page = await client.moments.getMoments({
  filteredByUserId: "USER_UID",
  limit: 20,
});
```

The result is cursor-based, so keep the `pageToken` from the previous response rather than changing the limit or filter between pages.

### Your own moments

```js
const mine = await client.moments.getAllMyMoments({
  limit: 50,
  startDate: "2026-01-01",
  endDate: "2026-12-31",
});
```

`getAllMyMoments()` combines the local posted-moments cache, chat messages that contain your moment thumbnails, and `getViews()` calls. It can be slower than a single feed request because views are fetched per moment.

### Shared moments from a friend

```js
const byUsername = await client.moments.getSharedMomentsByUsername("friend_username", 10);
const byUid = await client.moments.getSharedMomentsByUser("FRIEND_UID", 10);
```

Both walk the latest feed with other friends excluded and return moments authored by the requested account. The limit is optional.

### Filters and rollcall

```js
const filters = await client.moments.getFilters();

const posts = await client.moments.getRollcallPosts(); // current ISO week
const older = await client.moments.getRollcallPosts(42, 2026, "banner");
```

`getRollcallPosts()` defaults to the current ISO week and year, with `source: "banner"`.

## Interactions

```js
await client.moments.markAsViewed("MOMENT_UID");

await client.moments.react("MOMENT_UID", "❤️");
await client.moments.react("MOMENT_UID", "🔥", true); // from memory

await client.moments.comment("MOMENT_UID", "FRIEND_UID", "Great shot!");
```

- `react(momentUid, reaction = "❤️", fromMemory = false)` sends a reaction.
- `comment(momentUid, receiverUid, text, fromMemory = false)` creates a chat message with `sendChatMessageV2`.
- `markAsViewed(momentUid)` records a view.

### Views and reactions

```js
const views = await client.moments.getViews("MOMENT_UID");

console.log(views.count);
console.log(views.moment_views);
console.log(views.reactions); // [{ emoji, sender, created_at }]
```

`getViews()` reads view data from the API and also reads the moment's Firestore reactions collection.

### Delete a moment

```js
await client.moments.delete("MOMENT_UID");
```

Deletes by sending the UID as both `moment_uid` and `canonical_uid`.

## Return shape

A moment object produced by `getMoments()` typically looks like:

```js
{
  moment_uid: "...",
  user_uid: "...",
  thumbnail_url: "https://...",
  image_url: "https://...",
  video_url: "",
  caption: "...",
  overlays: [],
  created_at: "1760000000",
  date: "2026-10-09T12:00:00Z",
  md5: "..."
}
```

`created_at` is not guaranteed to be an ISO date string across every method. Feed and history methods can return Unix seconds as strings, while other paths return ISO strings or Firestore timestamps. Treat it as an opaque backend value unless you know which method produced it.

## Local cache

After a successful post, the SDK records a small entry in `my_moments_<uid>.json` next to the session file. `getAllMyMoments()` uses this cache to find moments that may no longer be in the feed.

The cache is best-effort. Deleting it does not delete posted moments, but it can reduce the completeness of `getAllMyMoments()`.
