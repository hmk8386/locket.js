const { fetchWithTimeout } = require("./http");

const UPDATE_CHECK_URL = "https://registry.npmjs.org/locket.js/latest";
const UPDATE_CHECK_TIMEOUT_MS = 3000;

function parseVersion(v) {
  if (typeof v !== "string") return null;
  const core = v.trim().replace(/^v/, "").split("-")[0].split("+")[0];
  const parts = core.split(".").map((p) => parseInt(p, 10));
  if (!parts.length || parts.some((n) => !Number.isFinite(n))) return null;
  while (parts.length < 3) parts.push(0);
  return parts;
}

// >0 when a > b, <0 when a < b, 0 when equal/unparseable.
function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

let inflight = null;
let notified = false;

// Fetches the latest published version once per process. When it is newer
// than `currentVersion`, prints a single update reminder line to stderr.
// Returns the latest version string, or null when unknown/up to date.
// Never throws: network failures are silent.
async function checkForUpdate(options = {}) {
  const {
    currentVersion,
    url = UPDATE_CHECK_URL,
    timeoutMs = UPDATE_CHECK_TIMEOUT_MS,
    env = process.env,
    writer = null,
  } = options || {};

  if (env && (env.LOCKET_NO_UPDATE_CHECK || env.LOCKET_JS_NO_UPDATE_CHECK)) return null;
  if (!inflight) {
    inflight = (async () => {
      try {
        const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } }, timeoutMs);
        if (!res.ok) return null;
        const data = await res.json().catch(() => null);
        return data && typeof data.version === "string" ? data.version : null;
      } catch (e) {
        return null;
      }
    })();
  }
  const latest = await inflight;
  if (!latest || !currentVersion) return null;
  if (compareVersions(latest, currentVersion) > 0 && !notified) {
    notified = true;
    const line = `[locket.js] Update available: ${currentVersion} -> ${latest}. Run "npm install locket.js@latest" to get the latest features and fixes.`;
    if (typeof writer === "function") writer(line);
    else process.stderr.write(line + "\n");
  }
  return latest;
}

module.exports = { checkForUpdate, compareVersions, UPDATE_CHECK_URL };
