const { LocketClient } = require("./lib/client");
const { DeviceProfile } = require("./lib/device");
const { SessionManager } = require("./lib/session");
const { AppCheckManager, createFileAppCheckProvider, createHttpAppCheckProvider, decodeTokenExpiry, isTokenExpired, DEFAULT_APPCHECK_PROXY_URL } = require("./lib/appcheck");
const { LocketError, AuthenticationError, LocketAPIError, AppCheckError, StorageUploadError } = require("./lib/exceptions");
const { UserModule } = require("./lib/modules/user");
const { MomentsModule, NoteType } = require("./lib/modules/moments");
const { FriendsModule } = require("./lib/modules/friends");
const { ChatModule, ReactionEmoji } = require("./lib/modules/chat");

module.exports = {
  LocketClient,
  DeviceProfile,
  SessionManager,
  AppCheckManager,
  createFileAppCheckProvider,
  createHttpAppCheckProvider,
  decodeTokenExpiry,
  isTokenExpired,
  DEFAULT_APPCHECK_PROXY_URL,
  LocketError,
  AuthenticationError,
  LocketAPIError,
  AppCheckError,
  StorageUploadError,
  UserModule,
  MomentsModule,
  NoteType,
  FriendsModule,
  ChatModule,
  ReactionEmoji
};