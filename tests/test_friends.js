const { test } = require("node:test");
const assert = require("node:assert/strict");
const { FriendsModule, DeviceProfile } = require("../index.js");

function createStubClient() {
  const calls = [];
  const client = {
    device: new DeviceProfile({ appVersion: "2.68.0", buildNumber: "2523" }),
    session: { uid: "uid-me", getValidToken: async () => "token" },
    user: {
      getProfileByUsername: async (username) => {
        if (username === "alice") return { uid: "Alice12345678901234567890123" };
        return { error: "not found" };
      }
    },
    postApi: async (endpoint, payload) => {
      calls.push({ endpoint, payload });
      return { status: 200, data: { ok: true } };
    }
  };
  return { client, calls, friends: new FriendsModule(client) };
}

test("FriendsModule.sendRequest and acceptRequest build expected payloads", async () => {
  const { friends, calls } = createStubClient();

  await friends.sendRequest("target-uid-1", "search");
  assert.equal(calls[0].endpoint, "sendFriendRequest");
  assert.equal(calls[0].payload.user_uid, "target-uid-1");
  assert.equal(calls[0].payload.source, "search");
  assert.equal(calls[0].payload.platform, "iOS");

  await friends.acceptRequest("target-uid-1");
  assert.deepEqual(calls[1], {
    endpoint: "acceptFriendRequest",
    payload: {
      user_uid: "target-uid-1",
      during_signup: false,
      ios_version: "2.68.0.2523"
    }
  });
});

test("FriendsModule remove/block/unblock resolve usernames and 28-char UIDs", async () => {
  const { friends, calls } = createStubClient();
  const uid28 = "Ab1Cd2Ef3Gh4Ij5Kl6Mn7Op8Qr90";

  await friends.remove(uid28);
  await friends.block("@alice");
  await friends.unblock("@alice");

  assert.deepEqual(calls[0], { endpoint: "removeFriend", payload: { user_uid: uid28 } });
  assert.deepEqual(calls[1], { endpoint: "blockFriend", payload: { user_uid: "Alice12345678901234567890123" } });
  assert.deepEqual(calls[2], { endpoint: "unblockUser", payload: { user_uid: "Alice12345678901234567890123" } });
});

test("FriendsModule.suggestFriends defaults to empty contacts array", async () => {
  const { friends, calls } = createStubClient();

  await friends.suggestFriends();
  assert.equal(calls[0].endpoint, "suggestFriends");
  assert.deepEqual(calls[0].payload.contacts, []);
});
