const { test } = require("node:test");
const assert = require("node:assert/strict");
const { UserModule, DeviceProfile } = require("../index.js");

function createStubClient() {
  const calls = [];
  const client = {
    device: new DeviceProfile({ installationId: "inst-1", appVersion: "2.68.0", buildNumber: "2523" }),
    session: { uid: "uid-me", getValidToken: async () => "token" },
    postApi: async (endpoint, payload) => {
      calls.push({ endpoint, payload });
      return { status: 200, endpoint, payload };
    }
  };
  return { client, calls, user: new UserModule(client) };
}

test("UserModule profile update helpers call changeProfileInfo", async () => {
  const { user, calls } = createStubClient();

  await user.updateName("Ada", "Lovelace");
  await user.updateBirthdate("1815-12-10");

  assert.deepEqual(calls[0], {
    endpoint: "changeProfileInfo",
    payload: { first_name: "Ada", last_name: "Lovelace" }
  });
  assert.deepEqual(calls[1], {
    endpoint: "changeProfileInfo",
    payload: { birthdate: "1815-12-10" }
  });
});

test("UserModule.syncClientData includes ios_version when autoSync is enabled", async () => {
  const { user, calls } = createStubClient();

  await user.syncClientData({ pushNotifications: false, extraData: { locale: "en" } });
  assert.deepEqual(calls[0], {
    endpoint: "setClientData",
    payload: {
      client_data: {
        ios_version: "2.68.0.2523",
        push_notifications_enabled: false,
        locale: "en"
      }
    }
  });

  await user.syncClientData({ pushNotifications: true, autoSync: false });
  assert.deepEqual(calls[1], {
    endpoint: "setClientData",
    payload: {
      client_data: {
        push_notifications_enabled: true
      }
    }
  });
});

test("UserModule.setNotificationToken respects autoFake and explicit token", async () => {
  const { user, calls } = createStubClient();

  await user.setNotificationToken({ fcmToken: "explicit-fcm", autoFake: false });
  assert.deepEqual(calls[0], {
    endpoint: "setNotificationToken",
    payload: {
      app: "locket",
      installation_id: "inst-1",
      notification_token: "explicit-fcm"
    }
  });

  await user.setNotificationToken({ autoFake: true });
  assert.equal(calls[1].endpoint, "setNotificationToken");
  assert.ok(calls[1].payload.notification_token.startsWith("inst-1:APA91b"));
});
