const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { ChatModule, ReactionEmoji } = require("../index.js");

function withTempChat(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locket-chat-test-"));
  const calls = [];
  const client = {
    session: {
      uid: "uid-me",
      sessionPath: path.join(dir, "session.json"),
      getValidToken: async () => "token"
    },
    postApi: async (endpoint, payload) => {
      calls.push({ endpoint, payload });
      if (endpoint === "sendChatMessageV2") {
        return { status: 200, data: { conversation_uid: "conv-1" } };
      }
      return { status: 200 };
    }
  };
  const chat = new ChatModule(client);
  return Promise.resolve()
    .then(() => fn({ chat, calls, dir }))
    .finally(() => fs.rmSync(dir, { recursive: true, force: true }));
}

test("ChatModule.getSupportedReactions returns a copy of OFFICIAL_PALETTE", () => {
  const palette = ChatModule.getSupportedReactions();
  assert.deepEqual(palette, ReactionEmoji.OFFICIAL_PALETTE);
  assert.notEqual(palette, ReactionEmoji.OFFICIAL_PALETTE);
});

test("ChatModule records, filters, updates, and guards message actions", async () => {
  await withTempChat(async ({ chat, calls }) => {
    const sent = await chat.sendMessage({ receiverUid: "uid-friend", text: "Hello!" });
    assert.ok(sent.msg_id);
    assert.equal(calls[0].endpoint, "sendChatMessageV2");
    assert.equal(calls[0].payload.msg, "Hello!");

    chat.recordMessage({
      conversationId: "conv-1",
      senderUid: "uid-friend",
      receiverUid: "uid-me",
      text: "Hey there",
      messageId: "msg-friend-1",
      timestamp: "2026-01-01T00:00:00.000Z"
    });
    chat.recordMessage({
      conversationId: "conv-1",
      senderUid: "uid-me",
      receiverUid: "uid-friend",
      text: "My message",
      messageId: "msg-me-1",
      timestamp: "2026-01-01T00:01:00.000Z"
    });

    const offline = await chat.getMessages({ conversationId: "conv-1", fetchServer: false });
    assert.equal(offline.length, 3);

    await assert.rejects(
      () => chat.deleteMessage("conv-1", "msg-friend-1"),
      /someone else/
    );
    await assert.rejects(
      () => chat.sendReaction("conv-1", "msg-me-1", ReactionEmoji.FIRE),
      /own message/
    );

    await chat.sendReaction("conv-1", "msg-friend-1", ReactionEmoji.FIRE);
    let afterReact = await chat.getMessages({ conversationId: "conv-1", fetchServer: false });
    let friendMsg = afterReact.find((m) => m.message_id === "msg-friend-1");
    assert.equal(friendMsg.reaction, ReactionEmoji.FIRE);
    assert.equal(friendMsg.has_reaction, true);

    await chat.removeReaction("conv-1", "msg-friend-1");
    afterReact = await chat.getMessages({ conversationId: "conv-1", fetchServer: false });
    friendMsg = afterReact.find((m) => m.message_id === "msg-friend-1");
    assert.equal(friendMsg.reaction, null);
    assert.equal(friendMsg.has_reaction, false);

    await chat.deleteMessage("conv-1", "msg-me-1");
    const afterDelete = await chat.getMessages({ conversationId: "conv-1", fetchServer: false });
    assert.equal(afterDelete.some((m) => m.message_id === "msg-me-1"), false);

    await chat.markAsRead({ conversationUid: "conv-1", sendReadReceipt: false });
    assert.deepEqual(calls.at(-1), {
      endpoint: "markAsRead",
      payload: { send_read_receipt: false, conversation_uid: "conv-1" }
    });
  });
});
