class LocketError extends Error {
  constructor(message) {
    super(message);
    this.name = "LocketError";
  }
}

class AuthenticationError extends LocketError {
  constructor(message) {
    super(message);
    this.name = "AuthenticationError";
  }
}

class LocketAPIError extends LocketError {
  constructor(message, statusCode = null, responseData = null) {
    super(message);
    this.name = "LocketAPIError";
    this.statusCode = statusCode;
    this.responseData = responseData;
  }
}

// Raised when a request is rejected (or would be rejected) because the
// Firebase App Check token is missing, expired, invalid or unavailable.
// Extends LocketAPIError so existing `instanceof LocketAPIError` handling
// (and `statusCode` / `responseData`) keeps working.
class AppCheckError extends LocketAPIError {
  // code: "missing" | "expired" | "invalid" | "unavailable" | "exchange_failed"
  constructor(message, statusCode = null, responseData = null, code = null) {
    super(message, statusCode, responseData);
    this.name = "AppCheckError";
    this.code = code;
  }
}

class StorageUploadError extends LocketError {
  constructor(message) {
    super(message);
    this.name = "StorageUploadError";
  }
}

module.exports = { LocketError, AuthenticationError, LocketAPIError, AppCheckError, StorageUploadError };