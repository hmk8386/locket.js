export interface DeviceModelInfo {
  name: string;
  model: string;
  hw: string;
  ios: string;
}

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
  customAnalytics?: Record<string, any> | null;
  appcheckToken?: string | null;
  instanceIdToken?: string | null;
}

export interface DeviceProfileDict {
  auto_emulate: boolean;
  installation_id: string;
  bundle_id: string;
  app_version: string;
  build_number: string;
  model_info: DeviceModelInfo;
  custom_user_agent: string | null;
  custom_analytics: Record<string, any> | null;
  appcheck_token: string | null;
  instance_id_token: string | null;
}

export class DeviceProfile {
  constructor(options?: DeviceProfileOptions);
  autoEmulate: boolean;
  installationId: string;
  bundleId: string;
  appVersion: string;
  buildNumber: string;
  modelInfo: DeviceModelInfo;
  customUserAgent: string | null;
  customAnalytics: Record<string, any> | null;
  appcheckToken: string | null;
  instanceIdToken: string | null;
  get userAgent(): string;
  get analyticsData(): Record<string, any>;
  get defaultHeaders(): Record<string, string>;
  setCustomDevice(options?: Omit<DeviceProfileOptions, "autoEmulate">): void;
  enableAutoEmulation(): void;
  toDict(): DeviceProfileDict;
  static fromDict(data?: Partial<DeviceProfileDict> | null): DeviceProfile;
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
  login(email: string, password: string): Promise<Record<string, any>>;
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
export function checkForUpdate(options?: {
  currentVersion?: string;
  url?: string;
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
  writer?: ((line: string) => void) | null;
}): Promise<string | null>;

export interface LocketClientOptions extends DeviceProfileOptions {
  sessionPath?: string;
  device?: DeviceProfile | null;
  appcheckProvider?: AppCheckProvider | null;
  appCheckProvider?: AppCheckProvider | null;
  appCheckToken?: string | null;
  appcheckFile?: string | null;
  appcheckProxyUrl?: string | false | null;
  appCheckProxyUrl?: string | false | null;
  appcheckProxySecret?: string | null;
  appCheckProxySecret?: string | null;
  checkForUpdates?: boolean | null;
  updateCheck?: boolean | null;
}

export interface SetDeviceOptions extends DeviceProfileOptions {
  appcheckProvider?: AppCheckProvider | null;
  appCheckProvider?: AppCheckProvider | null;
  appcheckFile?: string | null;
  appcheckProxyUrl?: string | false | null;
  appCheckProxyUrl?: string | false | null;
  appcheckProxySecret?: string | null;
  appCheckProxySecret?: string | null;
}

export interface AppCheckProxyOptions {
  secret?: string | null;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface PostApiOptions {
  timeoutMs?: number;
  requireAppCheck?: boolean;
}

export class LocketClient {
  static API_BASE: string;
  device: DeviceProfile;
  session: SessionManager;
  appcheck: AppCheckManager;
  user: UserModule;
  moments: MomentsModule;
  friends: FriendsModule;
  chat: ChatModule;
  constructor(options?: LocketClientOptions);
  setDevice(options?: SetDeviceOptions): void;
  setAppCheckToken(token: string | null): void;
  setAppCheckProvider(provider: AppCheckProvider | null): void;
  setAppCheckProxy(proxyUrl: string | null, options?: AppCheckProxyOptions): void;
  checkForUpdates(): Promise<string | null>;
  getAppCheckToken(forceRefresh?: boolean): Promise<string | null>;
  getAppCheckStatus(): AppCheckStatus;
  exchangeDeviceCheckToken(deviceToken: string, options?: { limitedUse?: boolean; timeoutMs?: number }): Promise<AppCheckTokenResult>;
  isAuthenticated(): boolean;
  login(email: string, password: string): Promise<Record<string, any>>;
  postApi(endpoint: string, payload?: Record<string, any> | null, options?: PostApiOptions): Promise<any>;
}

export class LocketError extends Error {}
export class AuthenticationError extends LocketError {}
export class LocketAPIError extends LocketError {
  statusCode: number | null;
  responseData: any;
  constructor(message: string, statusCode?: number | null, responseData?: any);
}
export type AppCheckErrorCode = "missing" | "expired" | "invalid" | "unavailable" | "exchange_failed";
export class AppCheckError extends LocketAPIError {
  code: AppCheckErrorCode | null;
  constructor(message: string, statusCode?: number | null, responseData?: any, code?: AppCheckErrorCode | null);
}
export class StorageUploadError extends LocketError {}

export interface SyncClientDataOptions {
  pushNotifications?: boolean;
  autoSync?: boolean;
  extraData?: Record<string, any> | null;
}

export interface SetNotificationTokenOptions {
  fcmToken?: string | null;
  autoFake?: boolean;
}

export interface AvatarUpdateResult {
  status: number;
  profile_picture_url: string;
  user?: Record<string, any>;
  error?: string;
}

export class UserModule {
  client: LocketClient;
  constructor(client: LocketClient);
  getProfile(userUid?: string | null): Promise<Record<string, any>>;
  getProfileByUsername(username: string): Promise<Record<string, any>>;
  updateProfile(kwargs: Record<string, any>): Promise<any>;
  updateName(firstName: string, lastName: string): Promise<any>;
  updateBirthdate(birthdate: string): Promise<any>;
  updateAvatar(imageOrUrl: string | Buffer | Uint8Array): Promise<AvatarUpdateResult>;
  uploadAvatar(filePathOrBytes: string | Buffer | Uint8Array): Promise<string>;
  syncClientData(options?: SyncClientDataOptions): Promise<any>;
  setNotificationToken(options?: SetNotificationTokenOptions): Promise<any>;
}

export interface MomentOverlayOptions {
  text?: string;
  noteType?: string;
  icon?: string | null;
  colors?: string[] | null;
  textColor?: string | null;
}

export interface OptimizeVideoOptions {
  targetSizeBytes?: number;
  maxDimension?: number;
  preserveResolution?: boolean;
  priority?: "balanced" | "audio" | "music" | "tieng" | "sound" | "video" | "resolution" | "hinh_anh" | string;
  progressCallback?: ((percent: number, message: string) => void) | null;
}

export interface UploadVideoOptions {
  contentType?: string;
  autoCompress?: boolean;
  priority?: OptimizeVideoOptions["priority"];
  progressCallback?: ((percent: number, message: string) => void) | null;
}

export interface PostMomentOptions {
  image?: string | Buffer | Uint8Array | null;
  caption?: string;
  video?: string | Buffer | Uint8Array | null;
  noteType?: string;
  icon?: string | null;
  colors?: string[] | null;
  textColor?: string | null;
  isPrivate?: boolean;
  recipients?: string[] | null;
  autoCompress?: boolean;
  priority?: OptimizeVideoOptions["priority"];
  progressCallback?: ((percent: number, message: string) => void) | null;
}

export interface MomentEntry {
  moment_uid: string;
  user_uid?: string;
  thumbnail_url?: string;
  image_url?: string;
  video_url?: string | null;
  caption?: string;
  overlays?: Record<string, any>[];
  created_at?: string;
  date?: any;
  md5?: string;
  source?: string;
  views_count?: number;
  viewers?: any[];
  reactions?: any[];
}

export interface GetMomentsOptions {
  filteredByUserId?: string | null;
  limit?: number;
  pageToken?: string | null;
}

export interface GetMomentsResult {
  moments: MomentEntry[];
  nextPageToken: string | null;
}

export interface GetAllMyMomentsOptions {
  limit?: number | null;
  startDate?: string | null;
  endDate?: string | null;
}

export class MomentsModule {
  static STORAGE_IMG_URL: string;
  static STORAGE_VIDEO_URL: string;
  client: LocketClient;
  constructor(client: LocketClient);
  recordPostedMoment(momentData: Record<string, any>): void;
  extractThumbnail(videoInput: string | Buffer | Uint8Array, timestampSec?: number): Promise<Buffer>;
  uploadImage(filePathOrBytes: string | Buffer | Uint8Array, contentType?: string): Promise<string>;
  optimizeVideo(videoInput: string | Buffer | Uint8Array, options?: OptimizeVideoOptions): Promise<Buffer>;
  uploadVideo(videoPathOrBytes: string | Buffer | Uint8Array, options?: UploadVideoOptions): Promise<string>;
  buildOverlay(options?: MomentOverlayOptions): Record<string, any>;
  post(options?: PostMomentOptions): Promise<Record<string, any>>;
  getLatest(): Promise<any[]>;
  getSharedMomentsByUsername(username: string, limit?: number | null): Promise<MomentEntry[]>;
  getSharedMomentsByUser(userUid: string, limit?: number | null): Promise<MomentEntry[]>;
  getFilters(): Promise<any>;
  markAsViewed(momentUid: string): Promise<any>;
  react(momentUid: string, reaction?: string, fromMemory?: boolean): Promise<any>;
  getRollcallPosts(weekOfYear?: number | null, year?: number | null, source?: string): Promise<any>;
  getAllMyMoments(options?: GetAllMyMomentsOptions): Promise<MomentEntry[]>;
  encodeQueryCursor(cursor: { date: string; docName: string }): string | null;
  decodeQueryCursor(token: string | null | undefined): { date: string; docName: string } | null;
  getDocDateValue(doc: Record<string, any> | null | undefined): string;
  parseFirestoreValue(value: Record<string, any> | null | undefined): any;
  getMoments(options?: GetMomentsOptions): Promise<GetMomentsResult>;
  getViews(momentUid: string): Promise<Record<string, any>>;
  comment(momentUid: string, receiverUid: string, text: string, fromMemory?: boolean): Promise<any>;
  delete(momentUid: string): Promise<any>;
}

export interface FriendRequestsResult {
  incoming: Record<string, any>[];
  outgoing: Record<string, any>[];
}

export class FriendsModule {
  client: LocketClient;
  constructor(client: LocketClient);
  getGroupsAndFriends(): Promise<any>;
  getAllFriends(): Promise<Record<string, any>[]>;
  getFriendRequests(): Promise<FriendRequestsResult>;
  resolveInviteTokenFromUsername(username: string): Promise<string | null>;
  fetchUserByInviteToken(inviteToken: string): Promise<Record<string, any>>;
  sendRequest(userUid: string, source?: string): Promise<any>;
  sendRequestByUsername(username: string): Promise<any>;
  acceptRequest(userUid: string): Promise<any>;
  remove(userUid: string): Promise<any>;
  block(userUid: string): Promise<any>;
  unblock(userUid: string): Promise<any>;
  suggestFriends(phoneContacts?: Record<string, any>[] | null): Promise<any>;
}

export interface ChatMessageReaction {
  sender: string | null;
  emoji: string | null;
  created_at: string | null;
}

export interface ChatMessageEntry {
  conversation_id: string;
  message_id: string | null;
  client_token: string | null;
  sender_uid: string;
  receiver_uid: string | null;
  is_me: boolean;
  text: string;
  has_reaction: boolean;
  reaction: string | null;
  reactions?: ChatMessageReaction[];
  timestamp: string;
}

export interface ChatConversationSummary {
  conversation_id: string;
  peer_uid: string | null;
  members: string[];
  unread_count: number;
  is_read: boolean;
  other_last_read_at: string | null;
  latest_message: {
    text: string | null;
    sender_uid: string | null;
    timestamp: string | null;
  };
}

export interface RecordMessageOptions {
  conversationId: string;
  senderUid: string;
  receiverUid: string | null;
  text: string;
  messageId?: string | null;
  clientToken?: string | null;
  timestamp?: string | null;
  reaction?: string | null;
}

export interface FetchMessagesOptions {
  conversationId?: string | null;
  otherUserId?: string | null;
}

export interface GetMessagesOptions {
  otherUserId?: string | null;
  conversationId?: string | null;
  fetchServer?: boolean;
}

export interface SendMessageOptions {
  receiverUid: string;
  text?: string | null;
  momentUid?: string | null;
}

export interface MarkAsReadOptions {
  conversationUid?: string | null;
  otherUserId?: string | null;
  sendReadReceipt?: boolean;
}

export interface ListenRealtimeOptions {
  autoReconnect?: boolean;
  maxReconnects?: number;
  reconnectDelayMs?: number;
}

export interface RealtimeChatController {
  readonly ws: any;
  close(): void;
  on(event: string, cb: (...args: any[]) => void): this;
}

export class ChatModule {
  client: LocketClient;
  ReactionEmoji: typeof ReactionEmoji;
  constructor(client: LocketClient);
  static getSupportedReactions(): string[];
  recordMessage(options: RecordMessageOptions): ChatMessageEntry;
  fetchMessagesFromServer(options?: FetchMessagesOptions): Promise<ChatMessageEntry[]>;
  getMessages(options?: GetMessagesOptions): Promise<ChatMessageEntry[]>;
  sendMessage(options: SendMessageOptions): Promise<Record<string, any>>;
  sendMoment(receiverUid: string, momentUid: string, text?: string | null): Promise<Record<string, any>>;
  deleteMessage(conversationUid: string, messageUid: string, validateOwnership?: boolean): Promise<any>;
  sendReaction(conversationId: string, messageId: string, emoji: string, validateReceiver?: boolean): Promise<any>;
  removeReaction(conversationId: string, messageId: string): Promise<any>;
  markAsRead(options?: MarkAsReadOptions): Promise<any>;
  getConversations(): Promise<ChatConversationSummary[]>;
  listenRealtime(
    otherUserId: string,
    onMessage: (data: any) => void | Promise<void>,
    options?: ListenRealtimeOptions
  ): Promise<RealtimeChatController>;
}

export class NoteType {
  static STANDARD: string;
  static REVIEW: string;
  static MUSIC: string;
  static LOCATION: string;
  static WEATHER: string;
  static TIME: string;
  static STREAK: string;
  static STAR_SIGN: string;
  static POLL: string;
  static LOCKET_COUNT: string;
  static COLORS: string;
  static HALLOWEEN_2026: string;
  static CHRISTMAS_EVE_2026: string;
  static CHRISTMAS_DAY_2026: string;
  static NEW_YEARS_EVE_2026: string;
  static NEW_YEARS_DAY_2027: string;
  static NEW_YEARS_DAY_2027_ALTERNATE: string;
  static AUTUMN_2026: string;
  static COLOR_PALETTE: string;
  static PARTY_TIME: string;
  static GOOD_MORNING: string;
  static GOODNIGHT: string;
  static OOTD: string;
  static MISS_YOU: string;
  static TOI_NHO_EM: string;
  static [key: string]: string;
}

export class ReactionEmoji {
  static YELLOW_HEART: string;
  static FIRE: string;
  static HEART_EYES: string;
  static TWO_HEARTS: string;
  static SPARKLE_HEART: string;
  static SMILING_HEARTS: string;
  static LAUGHING: string;
  static KISS: string;
  static HEART_HANDS: string;
  static RED_HEART: string;
  static DEFAULT_QUICK_REACTIONS: string[];
  static OFFICIAL_PALETTE: string[];
}

export {};
