const fs = require("fs");
const { fetchWithTimeout } = require("./http");
const { AppCheckError } = require("./exceptions");

const DEFAULT_APPCHECK_PROXY_URL = "https://getappchecktoken.locketjs.hmk.us.ci/appcheck";
const APPCHECK_EXCHANGE_BASE = "https://firebaseappcheck.googleapis.com/v1";
const APPCHECK_PROJECT_ID = "locket-4252a";
const APPCHECK_APP_ID = "1:641029076083:ios:cc8eb46290d69b234fa606";
const DEFAULT_FIREBASE_API_KEY = "AIzaSyCQngaaXQIfJaH0aS2l7REgIjD7nL431So";
const DEFAULT_CACHE_MS = 5 * 60 * 1000;
const EXPIRY_SKEW_MS = 60 * 1000;

function decodeTokenExpiry(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000;
    }
  } catch (e) {}
  return null;
}

// True only for a JWT whose `exp` is known and already past (allowing skew).
// Non-JWT / opaque tokens have no readable expiry and are never "expired" here.
function isTokenExpired(token, nowMs = Date.now(), skewMs = EXPIRY_SKEW_MS) {
  const expiresAt = decodeTokenExpiry(token);
  return expiresAt !== null && nowMs >= expiresAt - skewMs;
}

function parseTtlMs(ttl) {
  if (typeof ttl === "number" && Number.isFinite(ttl)) {
    return ttl > 1e12 ? ttl : ttl * 1000;
  }
  if (typeof ttl === "string") {
    const match = /^(\d+(?:\.\d+)?)s?$/.exec(ttl.trim());
    if (match) return parseFloat(match[1]) * 1000;
  }
  return null;
}

class AppCheckManager {
  constructor(options = {}) {
    const {
      token = null,
      provider = null,
      device = null,
      apiKey = DEFAULT_FIREBASE_API_KEY,
      projectId = APPCHECK_PROJECT_ID,
      appId = APPCHECK_APP_ID
    } = options;

    this.device = device;
    this.apiKey = apiKey;
    this.projectId = projectId;
    this.appId = appId;
    this.token = token || null;
    this.tokenExpiresAt = decodeTokenExpiry(this.token);
    this.provider = typeof provider === "function" ? provider : null;
    this.cachedToken = null;
    this.cachedExpiresAt = 0;
    this._inflight = null;
  }

  setDevice(device) {
    this.device = device;
  }

  setToken(token, expiresAt = null) {
    this.token = token || null;
    this.tokenExpiresAt = expiresAt !== null ? expiresAt : decodeTokenExpiry(this.token);
    // A newly set static token must not be shadowed by a still-fresh
    // cached provider/exchange token.
    this.cachedToken = null;
    this.cachedExpiresAt = 0;
  }

  setProvider(provider) {
    this.provider = typeof provider === "function" ? provider : null;
    this.cachedToken = null;
    this.cachedExpiresAt = 0;
  }

  _isFresh(token, expiresAt) {
    if (!token) return false;
    if (!expiresAt) return true;
    return Date.now() < expiresAt - EXPIRY_SKEW_MS;
  }

  _normalizeProviderResult(result) {
    if (typeof result === "string" && result) {
      return { token: result, expiresAt: decodeTokenExpiry(result) };
    }
    if (!result || typeof result !== "object") return null;

    const token = result.token || result.appCheckToken || result.appcheckToken || result.appcheck_token || result.value;
    if (typeof token !== "string" || !token) return null;

    let expiresAt = decodeTokenExpiry(token);
    if (!expiresAt && typeof result.expiresAt === "number") {
      expiresAt = result.expiresAt > 1e12 ? result.expiresAt : result.expiresAt * 1000;
    }
    if (!expiresAt && typeof result.expiresIn === "number") {
      expiresAt = Date.now() + result.expiresIn * 1000;
    }
    if (!expiresAt && result.ttl) {
      const ttlMs = parseTtlMs(result.ttl);
      if (ttlMs) expiresAt = Date.now() + ttlMs;
    }
    return { token, expiresAt: expiresAt || null };
  }

  async _callProvider(forceRefresh) {
    if (!this._inflight) {
      this._inflight = Promise.resolve()
        .then(() => this.provider({ forceRefresh }))
        .finally(() => { this._inflight = null; });
    }
    return this._inflight;
  }

  // Effective token without calling the provider: cached first, then static.
  _currentToken() {
    return this.cachedToken || this.token || null;
  }

  // Token status detection (no network, no provider call).
  // status: "missing" | "expired" | "expiring" | "valid" | "unknown"
  // ("unknown" = token present but no readable JWT expiry, e.g. opaque token)
  getStatus(nowMs = Date.now()) {
    const token = this._currentToken();
    const expiresAt = this.cachedToken ? (this.cachedExpiresAt || null) : this.tokenExpiresAt;
    if (!token) {
      return { status: "missing", token: null, expiresAt: null, expiresInMs: null, hasProvider: Boolean(this.provider) };
    }
    if (expiresAt) {
      const expiresInMs = expiresAt - nowMs;
      const status = expiresInMs <= 0 ? "expired"
        : expiresInMs <= EXPIRY_SKEW_MS ? "expiring" : "valid";
      return { status, token, expiresAt, expiresInMs, hasProvider: Boolean(this.provider) };
    }
    return { status: "unknown", token, expiresAt: null, expiresInMs: null, hasProvider: Boolean(this.provider) };
  }

  isExpired(nowMs = Date.now()) {
    return this.getStatus(nowMs).status === "expired";
  }

  async getToken(options = {}) {
    const { forceRefresh = false } = options || {};

    if (this.provider) {
      const hasFreshCached = this._isFresh(this.cachedToken, this.cachedExpiresAt);
      if (!forceRefresh && hasFreshCached) return this.cachedToken;

      try {
        const normalized = this._normalizeProviderResult(await this._callProvider(forceRefresh));
        if (normalized) {
          this.cachedToken = normalized.token;
          this.cachedExpiresAt = normalized.expiresAt || (Date.now() + DEFAULT_CACHE_MS);
          return normalized.token;
        }
      } catch (e) {}

      if (hasFreshCached) return this.cachedToken;
      // Provider gave nothing usable: fall through, but never hand back a
      // known-expired JWT below.
    } else if (!forceRefresh && this._isFresh(this.cachedToken, this.cachedExpiresAt)) {
      return this.cachedToken;
    }

    // A known-expired JWT must not be sent again (the server rejects it with
    // an opaque 401/403). Refresh from the provider above when there is one;
    // without one, report "no token" so callers can fail with a clear
    // AppCheckError instead of a doomed request.
    if (this.cachedToken && !isTokenExpired(this.cachedToken)) return this.cachedToken;
    if (this.token && !isTokenExpired(this.token)) return this.token;
    return null;
  }

  async exchangeDeviceToken(deviceToken, options = {}) {
    if (!deviceToken || typeof deviceToken !== "string") {
      throw new AppCheckError("App Check token exchange failed: deviceToken is required", null, null, "exchange_failed");
    }
    const { limitedUse = false, timeoutMs = 30000 } = options || {};
    const url = `${APPCHECK_EXCHANGE_BASE}/projects/${this.projectId}/apps/${this.appId}:exchangeDeviceCheckToken?key=${this.apiKey}`;
    const headers = {
      "Content-Type": "application/json",
      "Accept": "*/*",
      "X-Ios-Bundle-Identifier": (this.device && this.device.bundleId) || "com.locket.Locket",
      "User-Agent": (this.device && this.device.userAgent) || "com.locket.Locket/2.68.0 iPhone/18.1.0 hw/iPhone16_1",
      "X-Goog-Api-Key": this.apiKey
    };
    const body = { device_token: deviceToken, limited_use: Boolean(limitedUse) };

    let res;
    try {
      res = await fetchWithTimeout(url, { method: "POST", headers, body: JSON.stringify(body) }, timeoutMs);
    } catch (e) {
      throw new AppCheckError(`App Check token exchange failed: ${e && e.message ? e.message : e}`, null, null, "unavailable");
    }

    let data;
    try { data = await res.json(); } catch (e) { data = null; }

    if (!res.ok) {
      const errMsg = (data && data.error && (data.error.message || data.error)) || res.statusText || `HTTP ${res.status}`;
      throw new AppCheckError(`App Check token exchange failed: ${errMsg}`, res.status, data, "exchange_failed");
    }
    if (!data || !data.token) {
      throw new AppCheckError("App Check token exchange failed: missing token in response", res.status, data, "exchange_failed");
    }

    const token = data.token;
    const expiresAt = decodeTokenExpiry(token) || (parseTtlMs(data.ttl) ? Date.now() + parseTtlMs(data.ttl) : null);
    this.cachedToken = token;
    this.cachedExpiresAt = expiresAt || (Date.now() + DEFAULT_CACHE_MS);
    // Keep the static token in sync so getToken() still returns the
    // exchanged token after the provider/exchange cache expires.
    this.token = token;
    this.tokenExpiresAt = this.cachedExpiresAt;
    return { token, ttl: data.ttl || null, expiresAt: this.cachedExpiresAt };
  }
}

// --- Built-in provider factories -------------------------------------------
// Pure Node.js cannot mint an App Check token (Firebase requires an Apple
// DeviceCheck/App Attest attestation from a real iOS device). These helpers
// cover the legitimate sources without depending on any hosted third-party
// service: a token file you refresh yourself, or your own token endpoint.

// Reads a token (surrounding whitespace ignored) from a text file on every
// call, e.g. one captured from a request by the official Locket iOS app.
// Returns null when the file is missing/empty so the manager falls back.
function createFileAppCheckProvider(filePath) {
  if (!filePath || typeof filePath !== "string") {
    throw new AppCheckError("createFileAppCheckProvider: filePath is required", null, null, "unavailable");
  }
  return async function fileAppCheckProvider() {
    try {
      const token = fs.readFileSync(filePath, "utf-8").trim();
      return token || null;
    } catch (e) {
      return null;
    }
  };
}

// Calls an HTTP endpoint YOU control (e.g. a self-hosted token service backed
// by a real device) and extracts the token from common response shapes:
// "token", { token }, { data: { token } }. Optionally sends the current
// Firebase ID token as Bearer via `getIdToken` (sync or async).
function createHttpAppCheckProvider(options = {}) {
  const { url, headers = {}, getIdToken = null, timeoutMs = 30000 } = options || {};
  if (!url || typeof url !== "string") {
    throw new AppCheckError("createHttpAppCheckProvider: url is required", null, null, "unavailable");
  }
  return async function httpAppCheckProvider() {
    const reqHeaders = { Accept: "application/json", ...headers };
    if (typeof getIdToken === "function") {
      const idToken = await getIdToken();
      if (idToken) reqHeaders.Authorization = `Bearer ${idToken}`;
    }
    let res;
    try {
      res = await fetchWithTimeout(url, { method: "GET", headers: reqHeaders }, timeoutMs);
    } catch (e) {
      throw new AppCheckError(`App Check token request failed: ${e && e.message ? e.message : e}`, null, null, "unavailable");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const errMsg = (data && data.error && (data.error.message || data.error)) || res.statusText || `HTTP ${res.status}`;
      throw new AppCheckError(`App Check token request failed: ${errMsg}`, res.status, data, "unavailable");
    }
    const token = (data && typeof data === "object")
      ? (data.token || (data.data && data.data.token) || null)
      : null;
    if (!token) {
      throw new AppCheckError("App Check token request failed: missing token in response", res.status, data, "unavailable");
    }
    return token;
  };
}

module.exports = {
  AppCheckManager,
  createFileAppCheckProvider,
  createHttpAppCheckProvider,
  decodeTokenExpiry,
  isTokenExpired,
  DEFAULT_APPCHECK_PROXY_URL,
  APPCHECK_EXCHANGE_BASE,
  APPCHECK_PROJECT_ID,
  APPCHECK_APP_ID
};
