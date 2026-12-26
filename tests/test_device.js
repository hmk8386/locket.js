const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DeviceProfile } = require("../index.js");

test("DeviceProfile custom device overrides userAgent, analytics and headers", () => {
  const device = new DeviceProfile({
    autoEmulate: false,
    installationId: "install-123",
    bundleId: "com.example.App",
    appVersion: "3.0.0",
    buildNumber: "9001",
    hardwareModel: "iPhone16,2",
    modelName: "iPhone 15 Pro Max",
    iosVersion: "18.2.0",
    customUserAgent: "CustomAgent/1.0",
    customAnalytics: { platform: "custom" },
    appcheckToken: "ac-token",
    instanceIdToken: "iid-token"
  });

  assert.equal(device.autoEmulate, false);
  assert.equal(device.userAgent, "CustomAgent/1.0");
  assert.deepEqual(device.analyticsData, { platform: "custom" });
  assert.equal(device.modelInfo.hw, "hw/iPhone16,2");

  const headers = device.defaultHeaders;
  assert.equal(headers["User-Agent"], "CustomAgent/1.0");
  assert.equal(headers["x-ios-bundle-identifier"], "com.example.App");
  assert.equal(headers["X-Firebase-AppCheck"], "ac-token");
  assert.equal(headers["Firebase-Instance-Id-Token"], "iid-token");
});

test("DeviceProfile.enableAutoEmulation restores generated userAgent and analytics", () => {
  const device = new DeviceProfile({
    autoEmulate: false,
    customUserAgent: "CustomAgent/1.0",
    customAnalytics: { platform: "custom" }
  });
  device.enableAutoEmulation();

  assert.equal(device.autoEmulate, true);
  assert.equal(device.customUserAgent, null);
  assert.equal(device.customAnalytics, null);
  assert.ok(device.userAgent.includes(device.bundleId));
  assert.equal(device.analyticsData.platform, "ios");
});

test("DeviceProfile toDict / fromDict roundtrip preserves fields", () => {
  const original = new DeviceProfile({
    autoEmulate: false,
    installationId: "roundtrip-id",
    appVersion: "2.99.0",
    buildNumber: "4321",
    hardwareModel: "hw/iPhone15,2",
    modelName: "iPhone 14 Pro",
    iosVersion: "17.7",
    customUserAgent: "RT/1.0",
    appcheckToken: "tok-1"
  });

  const restored = DeviceProfile.fromDict(original.toDict());
  assert.deepEqual(restored.toDict(), original.toDict());
  assert.ok(DeviceProfile.fromDict(null) instanceof DeviceProfile);
});
