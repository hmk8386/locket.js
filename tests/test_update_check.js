const { test } = require("node:test");
const assert = require("node:assert/strict");
const { compareVersions, checkForUpdate } = require("../index.js");

test("compareVersions compares semver strings accurately", () => {
  assert.equal(compareVersions("0.0.8", "0.0.8"), 0);
  assert.equal(compareVersions("0.0.9", "0.0.8"), 1);
  assert.equal(compareVersions("0.0.8", "0.0.9"), -1);
  assert.equal(compareVersions("1.0.0", "0.9.9"), 1);
  assert.equal(compareVersions("v1.2.0", "1.2"), 0);
  assert.equal(compareVersions("1.0.0-beta.1", "1.0.0"), 0);
  assert.equal(compareVersions("invalid", "1.0.0"), 0);
});

test("checkForUpdate respects opt-out env variables without fetching", async () => {
  const result = await checkForUpdate({
    currentVersion: "0.0.8",
    url: "http://127.0.0.1:1/never-called",
    env: { LOCKET_NO_UPDATE_CHECK: "1" }
  });
  assert.equal(result, null);
});
