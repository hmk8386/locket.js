# Types & Constants

The package exports `NoteType` and `ReactionEmoji` alongside the client classes. Most methods return plain objects; the shapes below describe the fields the SDK constructs.

## NoteType

`NoteType` is a class of static string values. Each value corresponds to an entry in `caption_presets.json`, which supplies overlay text, colors, text color and sometimes an icon.

```js
const { NoteType } = require("locket.js");

await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.GOOD_MORNING,
});
```

Common values:

| Constant | Value |
|:--|:--|
| `NoteType.STANDARD` | `"standard"` |
| `NoteType.REVIEW` | `"review"` |
| `NoteType.MUSIC` | `"music"` |
| `NoteType.LOCATION` | `"location"` |
| `NoteType.WEATHER` | `"weather"` |
| `NoteType.TIME` | `"time"` |
| `NoteType.STREAK` | `"streak"` |
| `NoteType.STAR_SIGN` | `"star_sign"` |
| `NoteType.POLL` | `"poll"` |
| `NoteType.LOCKET_COUNT` | `"locket_count"` |
| `NoteType.COLORS` | `"colors"` |
| `NoteType.GOOD_MORNING` | `"good_morning"` |
| `NoteType.GOODNIGHT` | `"goodnight"` |
| `NoteType.OOTD` | `"ootd"` |
| `NoteType.MISS_YOU` | `"miss_you"` |
| `NoteType.FEELING_CUTE` | `"feeling_cute"` |
| `NoteType.COFFEE_TIME` | `"coffee_time"` |
| `NoteType.LOCKET_TIME` | `"locket_time"` |
| `NoteType.CINEMA_TIME` | `"cinema_time"` |
| `NoteType.WEDDING_TIME` | `"wedding_time"` |

Seasonal and Vietnamese presets are also present, for example `NoteType.HALLOWEEN_2026`, `NoteType.AUTUMN_2026`, `NoteType.TOI_NHO_EM` and `NoteType.DANG_GHEN`. The class contains many more static properties, including custom caption IDs. Inspect `NoteType` or `caption_presets.json` for the complete list.

When a note type has no matching preset and is not `standard`, `buildOverlay()` uses the value as the overlay type. A value beginning with `caption:` is treated as an overlay ID.

## ReactionEmoji

```js
const { ReactionEmoji } = require("locket.js");
```

| Constant | Value |
|:--|:--|
| `YELLOW_HEART` | `"💛"` |
| `FIRE` | `"🔥"` |
| `HEART_EYES` | `"😍"` |
| `TWO_HEARTS` | `"💕"` |
| `SPARKLE_HEART` | `"💖"` |
| `SMILING_HEARTS` | `"🥰"` |
| `LAUGHING` | `"😂"` |
| `KISS` | `"💋"` |
| `HEART_HANDS` | `"🫶"` |
| `RED_HEART` | `"❤️"` |

Arrays:

```js
ReactionEmoji.DEFAULT_QUICK_REACTIONS; // ["💛", "🔥", "😍", "💕"]
ReactionEmoji.OFFICIAL_PALETTE;        // all ten emoji above
```

`ChatModule.getSupportedReactions()` returns a copy of `OFFICIAL_PALETTE`. The class is also reachable per client instance as `client.chat.ReactionEmoji` (assigned in the `ChatModule` constructor).

## Return shapes

### Moment from `getMoments()`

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

Feed and shared-moment methods may include fewer fields or slightly different timestamp formats.

### `getMoments()` result

```js
{
  moments: [ /* moment objects */ ],
  nextPageToken: "..."
}
```

`nextPageToken` is `null` on the last page.

### View data

```js
{
  count: 12,
  moment_views: [ /* backend view records */ ],
  reactions: [
    {
      emoji: "❤️",
      sender: "USER_UID",
      created_at: "2026-10-09T12:00:00Z"
    }
  ]
}
```

### Conversation

```js
{
  conversation_id: "...",
  peer_uid: "...",
  members: ["YOUR_UID", "PEER_UID"],
  unread_count: 0,
  is_read: true,
  other_last_read_at: "2026-10-09T12:00:00Z",
  latest_message: {
    text: "...",
    sender_uid: "...",
    timestamp: "2026-10-09T12:00:00Z"
  }
}
```

### Chat message

```js
{
  conversation_id: "...",
  message_id: "...",
  client_token: "...",
  sender_uid: "...",
  receiver_uid: "...",
  is_me: false,
  text: "...",
  has_reaction: true,
  reaction: "❤️",
  reactions: [
    { sender: "USER_UID", emoji: "❤️", created_at: "..." }
  ],
  timestamp: "2026-10-09T12:00:00Z"
}
```

### Friend requests

```js
{
  incoming: [ /* profile objects */ ],
  outgoing: [ /* profile objects */ ]
}
```

### Session file

```js
{
  uid,
  email,
  idToken,
  refreshToken,
  expiresAt,
  device: {
    auto_emulate,
    installation_id,
    bundle_id,
    app_version,
    build_number,
    model_info,
    custom_user_agent,
    custom_analytics,
    appcheck_token,
    instance_id_token
  }
}
```

### Avatar update

```js
{
  status: 200,
  profile_picture_url: "https://...",
  user: { /* Firebase response */ }
}
```

## Timestamp caveat

Different methods build timestamps from different sources:

- Firestore timestamps (`timestampValue`)
- Unix seconds stored as strings (`created_at` in `getMoments()`)
- ISO strings from the SDK history files

Do not assume every `created_at` or `timestamp` field is an ISO 8601 string. Normalise values at the application boundary.
