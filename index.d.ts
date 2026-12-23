export interface DeviceProfileOptions {
  autoEmulate?: boolean;
  installationId?: string | null;
  bundleId?: string | null;
  appVersion?: string | null;
  buildNumber?: string | null;
  modelName?: string | null;
  iosVersion?: string | null;
  hardwareModel?: string | null;
  customUserAgent?: string | null;
  customAnalytics?: any;
  appcheckToken?: string | null;
  instanceIdToken?: string | null;
}

export class DeviceProfile {
  constructor(options?: DeviceProfileOptions);
  autoEmulate: boolean;
  installationId: string;
  bundleId: string;
  appVersion: string;
  buildNumber: string;
  modelInfo: { name: string; model: string; hw: string; ios: string };
  customUserAgent: string | null;
  customAnalytics: any;
  appcheckToken: string | null;
  instanceIdToken: string | null;
  get userAgent(): string;
  get analyticsData(): any;
  get defaultHeaders(): Record<string, string>;
  setCustomDevice(options?: any): void;
  enableAutoEmulation(): void;
  toDict(): any;
  static fromDict(data: any): DeviceProfile;
}

export class SessionManager {
  static FIREBASE_API_KEY: string;
  static FIREBASE_AUTH_URL: string;
  static FIREBASE_TOKEN_URL: string;
  static FIREBASE_APP_ID: string;
  sessionPath: string;
  device: DeviceProfile;
  uid: string | null;
  email: string | null;
  idToken: string | null;
  refreshToken: string | null;
  expiresAt: number;
  constructor(options?: { sessionPath?: string; device?: DeviceProfile | null });
  load(): boolean;
  save(): void;
  login(email: string, password: string): Promise<any>;
  refresh(): Promise<void>;
  getValidToken(): Promise<string>;
}

export interface AppCheckTokenResult {
  token: string;
  ttl?: string | number | null;
  expiresAt?: number | null;
}

export type AppCheckProvider = (options?: { forceRefresh?: boolean }) =>
  | string
  | AppCheckTokenResult
  | Promise<string | AppCheckTokenResult>;

export type AppCheckStatusValue = "missing" | "expired" | "expiring" | "valid" | "unknown";

export interface AppCheckStatus {
  status: AppCheckStatusValue;
  token: string | null;
  expiresAt: number | null;
  expiresInMs: number | null;
  hasProvider: boolean;
}

export class AppCheckManager {
  device: DeviceProfile | null;
  token: string | null;
  tokenExpiresAt: number | null;
  constructor(options?: {
    token?: string | null;
    provider?: AppCheckProvider | null;
    device?: DeviceProfile | null;
    apiKey?: string;
    projectId?: string;
    appId?: string;
  });
  setDevice(device: DeviceProfile | null): void;
  setToken(token: string | null, expiresAt?: number | null): void;
  setProvider(provider: AppCheckProvider | null): void;
  getStatus(nowMs?: number): AppCheckStatus;
  isExpired(nowMs?: number): boolean;
  getToken(options?: { forceRefresh?: boolean }): Promise<string | null>;
  exchangeDeviceToken(deviceToken: string, options?: { limitedUse?: boolean; timeoutMs?: number }): Promise<AppCheckTokenResult>;
}

export const DEFAULT_APPCHECK_PROXY_URL: string;
export function decodeTokenExpiry(token: string | null | undefined): number | null;
export function isTokenExpired(token: string | null | undefined, nowMs?: number, skewMs?: number): boolean;
export function createFileAppCheckProvider(filePath: string): AppCheckProvider;
export function createHttpAppCheckProvider(options: {
  url: string;
  headers?: Record<string, string>;
  getIdToken?: () => string | null | Promise<string | null>;
  timeoutMs?: number;
}): AppCheckProvider;

export const UPDATE_CHECK_URL: string;
export function compareVersions(a: string, b: string): number;
export function checkForUpdate(options?: { currentVersion?: string; url?: string; timeoutMs?: number }): Promise<string | null>;

export class LocketClient {
  static API_BASE: string;
  device: DeviceProfile;
  session: SessionManager;
  appcheck: AppCheckManager;
  user: any;
  moments: any;
  friends: any;
  chat: any;
  constructor(options?: any);
  setDevice(options?: any): void;
  setAppCheckToken(token: string | null): void;
  setAppCheckProvider(provider: AppCheckProvider | null): void;
  setAppCheckProxy(proxyUrl: string | null, options?: { secret?: string | null; headers?: Record<string, string>; timeoutMs?: number }): void;
  checkForUpdates(): Promise<string | null>;
  getAppCheckToken(forceRefresh?: boolean): Promise<string | null>;
  getAppCheckStatus(): AppCheckStatus;
  exchangeDeviceCheckToken(deviceToken: string, options?: { limitedUse?: boolean; timeoutMs?: number }): Promise<AppCheckTokenResult>;
  isAuthenticated(): boolean;
  login(email: string, password: string): Promise<any>;
  postApi(endpoint: string, payload?: any, options?: any): Promise<any>;
}

export class LocketError extends Error {}
export class AuthenticationError extends LocketError {}
export class LocketAPIError extends LocketError { statusCode: number | null; responseData: any; }
export class AppCheckError extends LocketAPIError { code: "missing" | "expired" | "invalid" | "unavailable" | "exchange_failed" | null; }
export class StorageUploadError extends LocketError {}

export class UserModule { constructor(client: LocketClient); [key: string]: any; }
export class MomentsModule { static STORAGE_IMG_URL: string; static STORAGE_VIDEO_URL: string; constructor(client: LocketClient); getMoments(options?: { filteredByUserId?: string | null; limit?: number; pageToken?: string | null }): Promise<{ moments: any[]; nextPageToken: string | null }>; [key: string]: any; }
export class FriendsModule { constructor(client: LocketClient); [key: string]: any; }
export class ChatModule { static getSupportedReactions(): string[]; constructor(client: LocketClient); [key: string]: any; ReactionEmoji: typeof ReactionEmoji; }
export class NoteType { static [key: string]: string; }
export class ReactionEmoji { static [key: string]: any; }

export {};