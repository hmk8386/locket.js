const { fetchWithTimeout } = require("./http");
const { LocketAPIError } = require("./exceptions");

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
    }

    if (this._isFresh(this.cachedToken, this.cachedExpiresAt)) return this.cachedToken;
    return this.token;
  }

  async exchangeDeviceToken(deviceToken, options = {}) {
    if (!deviceToken || typeof deviceToken !== "string") {
      throw new LocketAPIError("App Check token exchange failed: deviceToken is required", null, null);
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
      throw new LocketAPIError(`App Check token exchange failed: ${e && e.message ? e.message : e}`, null, null);
    }

    let data;
    try { data = await res.json(); } catch (e) { data = null; }

    if (!res.ok) {
      const errMsg = (data && data.error && (data.error.message || data.error)) || res.statusText || `HTTP ${res.status}`;
      throw new LocketAPIError(`App Check token exchange failed: ${errMsg}`, res.status, data);
    }
    if (!data || !data.token) {
      throw new LocketAPIError("App Check token exchange failed: missing token in response", res.status, data);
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

module.exports = {
  AppCheckManager,
  APPCHECK_EXCHANGE_BASE,
  APPCHECK_PROJECT_ID,
  APPCHECK_APP_ID
};
