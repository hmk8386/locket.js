const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { AppCheckManager, DeviceProfile, LocketAPIError, LocketClient } = require("../index.js");

function makeJwt(expSeconds) {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ exp: expSeconds })).toString("base64url");
  return `${header}.${payload}.signature`;
}

test("AppCheckManager returns static token", async () => {
  const manager = new AppCheckManager({ token: "static-token" });
  assert.strictEqual(await manager.getToken(), "static-token");
});

test("AppCheckManager caches provider token and supports force refresh", async () => {
  let calls = 0;
  const token = makeJwt(Math.floor(Date.now() / 1000) + 3600);
  const manager = new AppCheckManager({
    provider: async () => {
      calls += 1;
      return token;
    }
  });

  assert.strictEqual(await manager.getToken(), token);
  assert.strictEqual(await manager.getToken(), token);
  assert.strictEqual(calls, 1);

  assert.strictEqual(await manager.getToken({ forceRefresh: true }), token);
  assert.strictEqual(calls, 2);
});

test("AppCheckManager exchanges a DeviceCheck token", async () => {
  const originalFetch = global.fetch;
  const token = makeJwt(Math.floor(Date.now() / 1000) + 3600);
  let captured = null;
  global.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ token, ttl: "3600s" }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  try {
    const manager = new AppCheckManager({ device: new DeviceProfile({ autoEmulate: true }) });
    const result = await manager.exchangeDeviceToken("apple-devicecheck-token");
    assert.strictEqual(result.token, token);
    assert.ok(captured.url.includes("/projects/locket-4252a/apps/1:641029076083:ios:cc8eb46290d69b234fa606:exchangeDeviceCheckToken"));
    assert.deepStrictEqual(JSON.parse(captured.options.body), {
      device_token: "apple-devicecheck-token",
      limited_use: false
    });
    assert.strictEqual(captured.options.headers["X-Ios-Bundle-Identifier"], "com.locket.Locket");
    assert.strictEqual(await manager.getToken(), token);
  } finally {
    global.fetch = originalFetch;
  }
});

test("LocketClient injects provider App Check token and surfaces inner 401", async () => {
  const originalFetch = global.fetch;
  const token = makeJwt(Math.floor(Date.now() / 1000) + 3600);
  let capturedHeaders = null;
  global.fetch = async (url, options) => {
    capturedHeaders = options.headers;
    return new Response(JSON.stringify({ result: { status: 200, data: [] } }), {
      status: 200,
      headers: { "content-type": "application/json" }
    });
  };

  try {
    const client = new LocketClient({
      sessionPath: null,
      appcheckProvider: async () => token
    });
    client.session.uid = "test-uid";
    client.session.idToken = "id-token";
    client.session.expiresAt = Date.now() + 3600000;

    await client.postApi("sendFriendRequest", { user_uid: "target" });
    assert.strictEqual(capturedHeaders["X-Firebase-AppCheck"], token);
  } finally {
    global.fetch = originalFetch;
  }

  global.fetch = async () => new Response(JSON.stringify({
    result: { status: 401, errors: ["Firebase App Check token is invalid."] }
  }), {
    status: 200,
    headers: { "content-type": "application/json" }
  });

  try {
    const client = new LocketClient({ sessionPath: null });
    client.session.uid = "test-uid";
    client.session.idToken = "id-token";
    client.session.expiresAt = Date.now() + 3600000;
    await assert.rejects(
      client.postApi("sendFriendRequest", { user_uid: "target" }),
      (error) => error instanceof LocketAPIError &&
        error.statusCode === 401 &&
        /App Check token is invalid/.test(error.message)
    );
  } finally {
    global.fetch = originalFetch;
  }
});

test("AppCheckManager.setToken replaces a cached exchanged token", async () => {
  const originalFetch = global.fetch;
  const exchanged = makeJwt(Math.floor(Date.now() / 1000) + 3600);
  global.fetch = async () => new Response(JSON.stringify({ token: exchanged, ttl: "3600s" }), {
    status: 200,
    headers: { "content-type": "application/json" }
  });

  try {
    const manager = new AppCheckManager();
    await manager.exchangeDeviceToken("apple-devicecheck-token");
    assert.strictEqual(manager.token, exchanged);
    assert.strictEqual(await manager.getToken(), exchanged);

    manager.setToken("replacement-token");
    assert.strictEqual(await manager.getToken(), "replacement-token");
  } finally {
    global.fetch = originalFetch;
  }
});

test("constructor appcheckToken wins over a token saved in the session file", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "locket-appcheck-"));
  const sessionPath = path.join(dir, "session.json");
  try {
    const first = new LocketClient({ sessionPath, appcheckToken: "saved-token" });
    first.setAppCheckToken("saved-token");

    const second = new LocketClient({ sessionPath, appcheckToken: "fresh-token" });
    assert.strictEqual(second.device.appcheckToken, "fresh-token");
    assert.strictEqual(await second.getAppCheckToken(), "fresh-token");
    assert.strictEqual(second.session.device, second.device);

    const explicit = new DeviceProfile({ autoEmulate: true, appcheckToken: "explicit-token" });
    const third = new LocketClient({ sessionPath, device: explicit });
    assert.strictEqual(third.device, explicit);
    assert.strictEqual(await third.getAppCheckToken(), "explicit-token");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("setDevice applies appcheckToken in auto-emulate mode", async () => {
  const client = new LocketClient({ sessionPath: null });
  client.setDevice({ autoEmulate: true, appcheckToken: "device-token" });
  assert.strictEqual(client.device.appcheckToken, "device-token");
  assert.strictEqual(await client.getAppCheckToken(), "device-token");
});
