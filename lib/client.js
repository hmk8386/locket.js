const { DeviceProfile } = require("./device");
const { SessionManager } = require("./session");
const { AppCheckManager } = require("./appcheck");
const { UserModule } = require("./modules/user");
const { MomentsModule } = require("./modules/moments");
const { FriendsModule } = require("./modules/friends");
const { ChatModule } = require("./modules/chat");
const { LocketAPIError } = require("./exceptions");
const { fetchWithTimeout } = require("./http");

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
      ...deviceKwargs
    } = options;
    const initialAppCheckToken = appCheckToken || appcheckToken || null;
    const appCheckProviderFn = appCheckProvider || appcheckProvider || null;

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
    const { autoEmulate = true, appcheckProvider = null, appCheckProvider = null, ...rest } = options;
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
    }
    this.session.save();
  }

  async getAppCheckToken(forceRefresh = false) {
    return this.appcheck.getToken({ forceRefresh });
  }

  setAppCheckToken(token) {
    this.device.appcheckToken = token || null;
    this.appcheck.setToken(token);
    this.session.save();
  }

  setAppCheckProvider(provider) {
    this.appcheck.setProvider(provider);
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
    const { timeoutMs = 30000 } = options || {};
    const token = await this.session.getValidToken();
    const url = `${LocketClient.API_BASE}/${endpoint}`;
    const headers = {
      ...this.device.defaultHeaders,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8"
    };
    try {
      const appCheckToken = await this.appcheck.getToken();
      if (appCheckToken) headers["X-Firebase-AppCheck"] = appCheckToken;
    } catch (e) {}
    const body = {
      data: {
        ...(payload || {}),
        analytics: this.device.analyticsData
      }
    };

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
  }
}

module.exports = { LocketClient };