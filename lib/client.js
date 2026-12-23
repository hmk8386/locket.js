const { DeviceProfile } = require("./device");
const { SessionManager } = require("./session");
const { AppCheckManager, createFileAppCheckProvider, createHttpAppCheckProvider, DEFAULT_APPCHECK_PROXY_URL } = require("./appcheck");
const { UserModule } = require("./modules/user");
const { MomentsModule } = require("./modules/moments");
const { FriendsModule } = require("./modules/friends");
const { ChatModule } = require("./modules/chat");
const { LocketAPIError, AppCheckError } = require("./exceptions");
const { fetchWithTimeout } = require("./http");

const APPCHECK_HINT = "Hint: check client.getAppCheckStatus() and supply a fresh token via appcheckToken, appcheckProvider, appcheckFile, appcheckProxyUrl, or exchangeDeviceCheckToken() (App Check tokens expire after ~1 hour and cannot be minted in pure Node.js).";

function isAppCheckErrorMessage(message) {
  return typeof message === "string" && /app ?check/i.test(message);
}

function toAppCheckError(error, status, hintStatus) {
  const code = hintStatus === "expired" ? "expired" : hintStatus === "missing" ? "missing" : "invalid";
  return new AppCheckError(`${error.message} [App Check: ${code}] ${APPCHECK_HINT}`, status, error.responseData, code);
}

function extractErrorMessage(data, fallback) {
  const err = data && (data.error || data.errors || data.message);
  if (!err) return fallback;
  if (typeof err === "string") return err;
  if (typeof err.message === "string") return err.message;
  try { return JSON.stringify(err); } catch (e) { return String(err); }
}

class LocketClient {
  static API_BASE = "https://api.locketcamera.com";

  constructor(options = {}) {
    const {
      sessionPath = "locket.js_session.json",
      device = null,
      autoEmulate = true,
      appcheckProvider = null,
      appCheckProvider = null,
      appcheckToken = null,
      appCheckToken = null,
      appcheckFile = null,
      appcheckProxyUrl = null,
      appCheckProxyUrl = null,
      appcheckProxySecret = null,
      appCheckProxySecret = null,
      ...deviceKwargs
    } = options;
    const initialAppCheckToken = appCheckToken || appcheckToken || null;
    let appCheckProviderFn = appCheckProvider || appcheckProvider ||
      (appcheckFile ? createFileAppCheckProvider(appcheckFile) : null);
    // Default to the hosted bridge endpoint when the caller configured no
    // provider/file/proxy of their own; pass appcheckProxyUrl: "" (or false)
    // to opt out and stay fully manual.
    const initialProxyUrl = appCheckProxyUrl ?? appcheckProxyUrl ?? DEFAULT_APPCHECK_PROXY_URL;
    const initialProxySecret = appCheckProxySecret || appcheckProxySecret || null;

    if (device !== null) {
      this.device = device;
    } else if (!autoEmulate || Object.keys(deviceKwargs).length || initialAppCheckToken) {
      this.device = new DeviceProfile({ autoEmulate, ...deviceKwargs, appcheckToken: initialAppCheckToken });
    } else {
      this.device = new DeviceProfile({ autoEmulate: true });
    }
    this.session = new SessionManager({ sessionPath, device: this.device });
    if (device !== null) {
      // An explicitly supplied device wins over the profile persisted in
      // the session file (SessionManager.load() may have replaced it).
      this.session.device = this.device;
    } else if (this.session.device) {
      // Otherwise keep the persisted profile loaded from the session file,
      // so client.device and session.device stay the same object.
      this.device = this.session.device;
    }

    // An explicitly passed token wins over a token persisted in an older
    // session file, so callers can supply a fresh App Check token on
    // each run instead of reusing an expired saved one.
    const savedAppCheckToken = initialAppCheckToken || this.device.appcheckToken;
    if (savedAppCheckToken && this.device.appcheckToken !== savedAppCheckToken) {
      this.device.appcheckToken = savedAppCheckToken;
    }
    if (!appCheckProviderFn && initialProxyUrl) {
      // Proxy mode: the SDK fetches a fresh token on demand from the
      // configured bridge endpoint, sending the current Firebase ID token
      // automatically — callers never handle an App Check token by hand.
      appCheckProviderFn = createHttpAppCheckProvider({
        url: initialProxyUrl,
        headers: initialProxySecret ? { "x-proxy-secret": initialProxySecret } : {},
        getIdToken: async () => this.session.getValidToken(),
      });
    }
    this.appcheck = new AppCheckManager({
      token: savedAppCheckToken,
      provider: appCheckProviderFn,
      device: this.device
    });

    this.user = new UserModule(this);
    this.moments = new MomentsModule(this);
    this.friends = new FriendsModule(this);
    this.chat = new ChatModule(this);
  }

  setDevice(options = {}) {
    const { autoEmulate = true, appcheckProvider = null, appCheckProvider = null, appcheckFile = null, appcheckProxyUrl = null, appCheckProxyUrl = null, appcheckProxySecret = null, appCheckProxySecret = null, ...rest } = options;
    if (autoEmulate) {
      this.device.enableAutoEmulation();
    } else {
      this.device.setCustomDevice(rest);
    }
    this.appcheck.setDevice(this.device);
    if (rest.appcheckToken !== undefined && rest.appcheckToken !== null) {
      // Apply in both modes: enableAutoEmulation() does not consume
      // rest.appcheckToken the way setCustomDevice() does.
      this.device.appcheckToken = rest.appcheckToken;
      this.appcheck.setToken(rest.appcheckToken);
    }
    if (appcheckProvider || appCheckProvider) {
      this.appcheck.setProvider(appcheckProvider || appCheckProvider);
    } else if (appcheckFile) {
      this.appcheck.setProvider(createFileAppCheckProvider(appcheckFile));
    } else if (appcheckProxyUrl || appCheckProxyUrl) {
      this.setAppCheckProxy(appCheckProxyUrl || appcheckProxyUrl, {
        secret: appCheckProxySecret || appcheckProxySecret,
      });
    }
    this.session.save();
  }

  async getAppCheckToken(forceRefresh = false) {
    return this.appcheck.getToken({ forceRefresh });
  }

  getAppCheckStatus() {
    return this.appcheck.getStatus();
  }

  setAppCheckToken(token) {
    this.device.appcheckToken = token || null;
    this.appcheck.setToken(token);
    this.session.save();
  }

  setAppCheckProvider(provider) {
    this.appcheck.setProvider(provider);
  }

  // Point the client at a bridge/proxy endpoint that returns a fresh App
  // Check token ({"token": "..."} or {"data": {"token": "..."}}). The SDK
  // sends the current Firebase ID token as Bearer automatically and caches
  // the result until its JWT expiry, refreshing on demand — callers never
  // fetch or store an App Check token themselves. Pass null to clear.
  setAppCheckProxy(proxyUrl, options = {}) {
    const { secret = null, headers = {}, timeoutMs = 30000 } = options || {};
    if (!proxyUrl) {
      this.appcheck.setProvider(null);
      return;
    }
    this.appcheck.setProvider(createHttpAppCheckProvider({
      url: proxyUrl,
      headers: { ...headers, ...(secret ? { "x-proxy-secret": secret } : {}) },
      getIdToken: async () => this.session.getValidToken(),
      timeoutMs,
    }));
  }

  async exchangeDeviceCheckToken(deviceToken, options = {}) {
    const result = await this.appcheck.exchangeDeviceToken(deviceToken, options);
    this.device.appcheckToken = result.token;
    this.session.save();
    return result;
  }

  isAuthenticated() {
    return Boolean(this.session.idToken && this.session.uid);
  }

  async login(email, password) {
    return this.session.login(email, password);
  }

  async postApi(endpoint, payload = null, options = {}) {
    const { timeoutMs = 30000, requireAppCheck = false } = options || {};
    const token = await this.session.getValidToken();
    const url = `${LocketClient.API_BASE}/${endpoint}`;
    const baseHeaders = {
      ...this.device.defaultHeaders,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8"
    };
    const body = {
      data: {
        ...(payload || {}),
        analytics: this.device.analyticsData
      }
    };

    const resolveAppCheckToken = async (forceRefresh) => {
      try { return await this.appcheck.getToken({ forceRefresh }); } catch (e) { return null; }
    };

    let appCheckToken = await resolveAppCheckToken(false);
    if (requireAppCheck && !appCheckToken) {
      const status = this.appcheck.getStatus().status;
      throw new AppCheckError(
        `App Check token ${status === "expired" ? "expired" : "is missing"}: ${endpoint} requires a valid X-Firebase-AppCheck token. ${APPCHECK_HINT}`,
        null, null, status === "expired" ? "expired" : "missing"
      );
    }

    const sendOnce = async (withAppCheckToken) => {
      const headers = { ...baseHeaders };
      if (withAppCheckToken) headers["X-Firebase-AppCheck"] = withAppCheckToken;
      else delete headers["X-Firebase-AppCheck"]; // never send a known-expired static token
      let res;
      try {
        res = await fetchWithTimeout(url, { method: "POST", headers, body: JSON.stringify(body) }, timeoutMs);
      } catch (e) {
        throw new LocketAPIError(`Network request failed for ${endpoint}: ${e && e.message ? e.message : e}`, null, null);
      }
      let data;
      try { data = await res.json(); } catch (e) { data = { status: res.status, error: res.statusText }; }

      if (!res.ok) {
        const errMsg = extractErrorMessage(data, res.statusText || `HTTP ${res.status}`);
        throw new LocketAPIError(`API request to ${endpoint} failed: ${errMsg}`, res.status, data);
      }
      if (data && (data.error || data.errors)) {
        const errMsg = extractErrorMessage(data, "Unknown API error");
        throw new LocketAPIError(`API request to ${endpoint} failed: ${errMsg}`, (data && data.status) || res.status, data);
      }
      const result = (data && data.result) ? data.result : data;
      if (result && typeof result === "object") {
        const status = typeof result.status === "number" ? result.status : null;
        const hasErrors = Array.isArray(result.errors) ? result.errors.length > 0 : Boolean(result.errors);
        if (hasErrors || (status !== null && status >= 400)) {
          const errMsg = extractErrorMessage(result, status ? `Locket API error ${status}` : "Unknown API error");
          throw new LocketAPIError(`API request to ${endpoint} failed: ${errMsg}`, status || res.status, data);
        }
      }
      return result;
    };

    try {
      return await sendOnce(appCheckToken);
    } catch (error) {
      if (!(error instanceof LocketAPIError) || error instanceof AppCheckError || !isAppCheckErrorMessage(error.message)) {
        throw error;
      }
      // Server rejected the App Check token: refresh once via the provider
      // and retry a single time with a different token, instead of surfacing
      // an opaque 401/403.
      const freshToken = await resolveAppCheckToken(true);
      if (freshToken && freshToken !== appCheckToken) {
        try {
          return await sendOnce(freshToken);
        } catch (retryError) {
          if (retryError instanceof LocketAPIError && !(retryError instanceof AppCheckError) && isAppCheckErrorMessage(retryError.message)) {
            throw toAppCheckError(retryError, retryError.statusCode, this.appcheck.getStatus().status);
          }
          throw retryError;
        }
      }
      throw toAppCheckError(error, error.statusCode, this.appcheck.getStatus().status);
    }
  }
}

module.exports = { LocketClient };