# Chat

Chat methods are available as `client.chat`. Real-time streaming uses the `ws` package, which is a dependency of `locket.js`.

```js
await client.chat.sendMessage({
  receiverUid: "FRIEND_UID",
  text: "Hey!",
});
```

## Conversations

```js
const conversations = await client.chat.getConversations();
```

Reads the signed-in user's conversations from Firestore. Each item has this shape:

```js
{
  conversation_id: "...",
  peer_uid: "...",
  members: ["YOUR_UID", "PEER_UID"],
  unread_count: 0,
  is_read: true,
  other_last_read_at: "2026-10-09T12:00:00Z",
  latest_message: {
    text: "Hey!",
    sender_uid: "...",
    timestamp: "2026-10-09T12:00:00Z"
  }
}
```

If the token or Firestore request fails, the method returns an empty array.

## Reading messages

```js
const messages = await client.chat.getMessages({
  otherUserId: "FRIEND_UID",
});
```

Options:

| Option | Default | Description |
|:--|:--|:--|
| `otherUserId` | `null` | Peer UID |
| `conversationId` | `null` | Conversation UID; avoids peer lookup |
| `fetchServer` | `true` | Try Firestore first, then fall back to the local cache |

When only `otherUserId` is supplied, the SDK scans the user's conversations to find the one whose `members` array contains that UID. If it cannot find one, it returns `[]`.

Server messages are also written to the local chat history. If the server request returns nothing, `getMessages()` falls back to matching entries in the local history file.

### Message shape

```js
{
  conversation_id: "...",
  message_id: "...",
  client_token: "...",
  sender_uid: "...",
  receiver_uid: "...",
  is_me: false,
  text: "Hello",
  has_reaction: true,
  reaction: "❤️",
  reactions: [
    { sender: "YOUR_UID", emoji: "❤️", created_at: "2026-10-09T12:00:00Z" }
  ],
  timestamp: "2026-10-09T12:00:00Z"
}
```

## Sending messages

```js
const sent = await client.chat.sendMessage({
  receiverUid: "FRIEND_UID",
  text: "Hello from Node.js",
});
```

The SDK generates an uppercase UUID as the `client_token`, sends `sendChatMessageV2`, and records the message locally when the response contains a `conversation_uid`. If the response has no `msg_id`, the client token is returned as `msg_id`.

### Share a moment

```js
await client.chat.sendMoment("FRIEND_UID", "MOMENT_UID", "Look at this");
```

This is `sendMessage({ receiverUid, text, momentUid })`. When no text is supplied for a moment message, the SDK sends a zero-width space as the message body.

## Reactions

```js
await client.chat.sendReaction("CONVERSATION_UID", "MESSAGE_UID", "🔥");
await client.chat.sendReaction("CONVERSATION_UID", "MESSAGE_UID", "🔥🥰");
await client.chat.removeReaction("CONVERSATION_UID", "MESSAGE_UID");
```

The SDK supports the official reaction palette:

```js
const { ChatModule, ReactionEmoji } = require("locket.js");

console.log(ChatModule.getSupportedReactions());
// ["💛", "💖", "🥰", "😂", "🔥", "💋", "🫶", "❤️", "😍", "💕"]

console.log(ReactionEmoji.DEFAULT_QUICK_REACTIONS);
// ["💛", "🔥", "😍", "💕"]
```

`sendReaction()` checks the local message cache when `validateReceiver` is `true` (the default) and throws when it can identify the target as your own message:

```text
Cannot react to your own message (MESSAGE_UID). Locket only allows reactions on friend's messages.
```

Pass `false` to skip that local check. The backend may still reject the request.

## Recalling a message

```js
await client.chat.deleteMessage("CONVERSATION_UID", "MESSAGE_UID");
```

When `validateOwnership` is `true` (the default), the SDK checks the local cache and throws if it knows the message was sent by someone else. After a successful response (`status === 200`), the message is removed from the local cache.

## Read receipts

```js
await client.chat.markAsRead({
  conversationUid: "CONVERSATION_UID",
  sendReadReceipt: true,
});
```

You can use `otherUserId` instead of `conversationUid`. Set `sendReadReceipt: false` to mark the conversation read without sending a receipt.

## Real-time messages

```js
const controller = await client.chat.listenRealtime(
  "FRIEND_UID",
  (message) => {
    console.log("Incoming:", message);
  },
  {
    autoReconnect: true,
    maxReconnects: 10,
    reconnectDelayMs: 2000,
  }
);

// Later
controller.close();
```

`listenRealtime()` opens a WebSocket to the Locket chat endpoint and calls `onMessage` for each event. The payload is parsed as JSON when possible; otherwise the raw string is passed.

The returned controller exposes:

| Member | Description |
|:--|:--|
| `ws` | The current WebSocket instance (getter) |
| `close()` | Stop the listener and close the socket |
| `on(event, callback)` | Attach a listener to the current socket, for example `"error"` |

Reconnects are delayed by `reconnectDelayMs * attempt`, capped at 30 seconds, and stop after `maxReconnects` attempts or after `close()` is called. The SDK ignores socket error events internally; attach your own `"error"` handler through `controller.on()` if you need diagnostics.

### Username shortcut

If the first argument looks like a username (less than 28 characters and containing no uppercase letters), the SDK tries to resolve it to a UID first. For predictable behaviour, pass the UID.

## Local chat history

Chat history is stored in `chat_history.json` next to the session file. It is used for:

- falling back when the server returns no messages
- knowing which cached messages are yours
- ownership checks for recalls and reactions

The cache is plain JSON and is not encrypted. Do not treat it as a complete archive of server history.
