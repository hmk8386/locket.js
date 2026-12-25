# locket.js - Danh mục API đầy đủ (Tiếng Việt)

> **File này dùng để làm gì?** Đây là tài liệu tham khảo API của SDK Node.js phiên bản `0.0.x`: toàn bộ class, method, tham số và giá trị trả về. Mới bắt đầu? Đọc [tổng quan](overview-vi.md); cần ví dụ từng bước? Đọc [INTEGRATION_VI.md](INTEGRATION_VI.md).

| Nếu bạn muốn... | Đi đến |
|:---|:---|
| Tổng quan, cài đặt & khởi đầu nhanh | [tổng quan](overview-vi.md) (VI) · [overview](overview.md) (EN) |
| Hướng dẫn tích hợp từng bước | [INTEGRATION_VI.md](INTEGRATION_VI.md) (VI) · [INTEGRATION.md](INTEGRATION.md) (EN) |
| Bản tiếng Anh của danh mục này | [FEATURES.md](FEATURES.md) |

> **Phiên bản:** 0.0.8 · **Gói npm:** [locket.js](https://www.npmjs.com/package/locket.js) · **Giấy phép:** PolyForm-Noncommercial-1.0.0

---

## Mục lục

1. [Kiến trúc tổng quan](#1-kiến-trúc-tổng-quan)
2. [`LocketClient`](#2-locketclient)
3. [`DeviceProfile`](#3-deviceprofile)
4. [`SessionManager`](#4-sessionmanager)
5. [`client.user`](#5-clientuser)
6. [`client.moments`](#6-clientmoments)
7. [`client.friends`](#7-clientfriends)
8. [`client.chat`](#8-clientchat)
9. [Ngoại lệ](#9-ngoại-lệ)
10. [Đóng gói & phát hành](#10-đóng-gói--phát-hành)

---

## 1. Kiến trúc tổng quan

```
locket.js/
├── LocketClient (điểm vào)
│   ├── .device   -> DeviceProfile  (giả lập iOS, headers, analytics)
│   ├── .session  -> SessionManager (xác thực Firebase & làm mới token)
│   ├── .appcheck -> AppCheckManager (App Check token: tĩnh/provider/file/HTTP/đổi từ DeviceCheck, trạng thái & hết hạn)
│   ├── .user     -> UserModule     (hồ sơ & cài đặt)
│   ├── .moments  -> MomentsModule  (media, feed, cảm xúc)
│   ├── .friends  -> FriendsModule  (bạn bè, nhóm, chặn)
│   └── .chat     -> ChatModule     (tin nhắn & WebSocket)
└── index.js xuất client, các lớp session/device, AppCheckManager, bốn module, NoteType, ReactionEmoji và các lớp ngoại lệ
```

Trừ khi ghi chú khác, mọi method đều `async`. Thư viện dùng CommonJS: `const { LocketClient } = require("locket.js");`

## 2. `LocketClient`

| Thành viên | Chữ ký | Mô tả |
|:---|:---|:---|
| constructor | `new LocketClient({ sessionPath, device, autoEmulate, appcheckToken, appcheckProvider, ...deviceOptions })` | Tạo client; tự đọc session từ `sessionPath` nếu có. Các trường thiết bị lẻ (vd `modelName`, `hardwareModel`) được chuyển cho `DeviceProfile`. Token `appcheckToken` truyền tường minh thắng token đã lưu trong file session cũ. |
| `login` | `await client.login(email, password)` | Đăng nhập Firebase và lưu session. |
| `checkForUpdates` | `await client.checkForUpdates()` | Kiểm tra npm registry một lần mỗi process; nếu có bản mới hơn bản đã cài thì in một dòng nhắc update ra stderr. Tự chạy khi tạo client trừ khi `checkForUpdates: false` / env `LOCKET_NO_UPDATE_CHECK=1`. |
| `isAuthenticated` | `client.isAuthenticated()` | `true` khi đủ cả `session.uid` và `session.idToken` (không kiểm tra hết hạn). |
| `setDevice` | `client.setDevice(options)` | Cập nhật profile thiết bị tại chỗ từ object options thuần (không nhận `DeviceProfile` instance) và lưu session. `{ autoEmulate: true }` bật lại preset; `{ autoEmulate: false, ...fields }` chuyển sang giá trị tự đặt. |
| `appcheck` | `client.appcheck` | Thể hiện `AppCheckManager` (thuộc tính). |
| `getAppCheckToken` | `await client.getAppCheckToken(forceRefresh)` | Tìm token App Check hiện tại (cache provider → token đã đổi → token tĩnh) hoặc `null`; JWT đã hết hạn được làm mới qua provider hoặc trả `null`, không bao giờ gửi token hết hạn. |
| `getAppCheckStatus` | `client.getAppCheckStatus()` | `{ status, expiresAt, expiresInMs, hasProvider }` — `missing` / `expired` / `expiring` / `valid` / `unknown`, không gọi mạng. Bridge endpoint là nguồn chính mặc định; `createHttpAppCheckProvider({ url, getIdToken })` trỏ tới endpoint của bạn, còn file token (`createFileAppCheckProvider(path)` / `appcheckFile`) chỉ là fallback. |
| `setAppCheckToken` | `client.setAppCheckToken(token)` | Đặt token tĩnh cho profile thiết bị, manager và session đã lưu. |
| `setAppCheckProvider` | `client.setAppCheckProvider(provider)` | Đặt provider trả về chuỗi token hoặc `{ token, ttl }` / `{ token, expiresIn }` / `{ token, expiresAt }`. Không lưu xuống đĩa. |
| `setAppCheckProxy` / `appcheckProxyUrl` | `client.setAppCheckProxy(url, { secret })` hoặc option constructor | Tự động lấy token mới từ bridge endpoint (SDK gửi Firebase ID token dạng `Bearer`, tuỳ chọn `x-proxy-secret`); không phải xử lý token bằng tay. Mặc định dùng bridge hosted (`DEFAULT_APPCHECK_PROXY_URL`); truyền `""` để tắt. |
| `exchangeDeviceCheckToken` | `await client.exchangeDeviceCheckToken(deviceToken, options)` | Đổi Apple DeviceCheck token qua Firebase `exchangeDeviceCheckToken` và lưu App Check token được cấp. |
| `postApi` | `await client.postApi(endpoint, payload, options)` | Gọi trực tiếp endpoint backend khi chưa có wrapper. Gửi `X-Firebase-AppCheck` khi có token, ném lỗi khi `result.errors` / `result.status >= 400` ở lớp trong, tự thử lại một lần với token mới khi bị từ chối vì App Check, và ném `AppCheckError` (có `code`) khi App Check là nguyên nhân. `{ requireAppCheck: true }` báo lỗi ngay trước khi gửi. |

## 3. `DeviceProfile`

Giả lập iPhone thật cho các kết nối HTTP/WebSocket. `autoEmulate: true` (mặc định) chọn ngẫu nhiên iPhone đời mới; `false` dùng thông số bạn cung cấp.

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",   // hoặc "hw/iPhone16_1"
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
  buildNumber: "2523",
});
const client = new LocketClient({ sessionPath: "session.json", device });
```

| Thành viên | Kiểu | Mô tả |
|:---|:---|:---|
| `autoEmulate` | boolean | Dùng preset có sẵn (`true`) hay thông số tự nhập (`false`). |
| `installationId` | string | Mã định danh cài đặt 22 ký tự. |
| `bundleId` | string | Mặc định `com.locket.Locket`. |
| `appVersion` / `buildNumber` | string | Thông tin phiên bản client Locket. |
| `modelInfo` | object | `{ name, model, hw, ios }`. |
| `customUserAgent` / `customAnalytics` | any | Giá trị ghi đè, chỉ dùng ở chế độ tự đặt (`autoEmulate: false`). |
| `appcheckToken` / `instanceIdToken` | string \| null | Giá trị tĩnh dự phòng cho header `X-Firebase-AppCheck` (nên ưu tiên `appcheckProvider` của client khi token xoay vòng) / `Firebase-Instance-Id-Token`. |
| `userAgent` | getter | User-Agent chuẩn iOS. |
| `analyticsData` | getter | Cờ thử nghiệm Protobuf và metadata client. |
| `defaultHeaders` | getter | Header gồm `x-ios-bundle-identifier`; `postApi` có thể ghi đè `X-Firebase-AppCheck` bằng token mới hơn từ manager. |
| `setCustomDevice(options)` | method | Chuyển sang thiết bị tự định nghĩa. |
| `enableAutoEmulation()` | method | Chuyển lại chế độ tự động. |
| `toDict()` | method | Chuyển đổi sang object để lưu session. |
| `DeviceProfile.fromDict(data)` | static | Khôi phục profile từ định dạng `toDict()`; truyền giá trị falsy trả về profile mặc định. |

Preset có sẵn: iPhone 13 Pro, iPhone 13, iPhone 14 Pro, iPhone 14 Pro Max, iPhone 15 Pro.

## 4. `SessionManager`

| Method | Chữ ký | Mô tả |
|:---|:---|:---|
| `load` | `session.load()` | Đọc session từ đĩa. |
| `save` | `session.save()` | Ghi session JSON (quyền `0600` ngoài Windows). |
| `login` | `await session.login(email, password)` | Đăng nhập Firebase bằng email/mật khẩu. |
| `refresh` | `await session.refresh()` | Ép làm mới token qua Secure Token API. |
| `getValidToken` | `await session.getValidToken()` | Trả `idToken` hợp lệ, tự làm mới ngầm khi sắp hết hạn. |

## 5. `client.user`

| Method | Mô tả |
|:---|:---|
| `getProfile(userUid = null)` | Hồ sơ hiện tại hoặc hồ sơ người khác theo UID. |
| `getProfileByUsername(username)` | Tra cứu hồ sơ từ `locket.cam/<username>`. |
| `updateProfile(kwargs)` | Cập nhật hồ sơ ở mức thấp. |
| `updateName(firstName, lastName)` | Đổi tên hiển thị. |
| `updateBirthdate(birthdate)` | Đặt ngày sinh (`YYYY-MM-DD`). |
| `updateAvatar(imageOrUrl)` | Đường dẫn file, bytes hoặc URL Firebase Storage. |
| `uploadAvatar(filePathOrBytes)` | Upload avatar (tự chuyển WebP). |
| `syncClientData(options)` | Đồng bộ phiên bản app / cài đặt thông báo. |
| `setNotificationToken(options)` | Đăng ký token push notification. |

## 6. `client.moments`

| Method | Mô tả |
|:---|:---|
| `post(options)` | Đăng khoảnh khắc ảnh/video (xem options bên dưới). |
| `getLatest()` | Feed mới nhất từ bạn bè. |
| `getMoments({ filteredByUserId, limit, pageToken })` | Lịch sử phân trang bằng cursor; trả `{ moments, nextPageToken }`. |
| `getAllMyMoments(options)` | Tất cả khoảnh khắc của bạn. |
| `getSharedMomentsByUsername(username, limit)` | Khoảnh khắc mới nhất của một người bạn. |
| `getSharedMomentsByUser(userUid, limit)` | Tương tự nhưng theo UID. |
| `getViews(momentUid)` | Số lượt xem và danh sách người xem, kèm `reactions` từ Firestore. |
| `react(momentUid, reaction = "❤️", fromMemory = false)` | Thả cảm xúc emoji. |
| `comment(momentUid, receiverUid, text, fromMemory = false)` | Bình luận (gửi dưới dạng tin nhắn chat). |
| `markAsViewed(momentUid)` | Đánh dấu đã xem. |
| `delete(momentUid)` | Xóa khoảnh khắc của bạn. |
| `getFilters()` | Danh sách filter có sẵn. |
| `getRollcallPosts(weekOfYear?, year?, source = "banner")` | Bài banner rollcall; mặc định tuần/năm ISO hiện tại. |
| `uploadImage(filePathOrBytes, contentType = "image/webp")` | Upload ảnh; trả URL tải Firebase Storage. |
| `uploadVideo(videoPathOrBytes, options?)` | Upload video (tự nén khi >= 6 MiB); trả URL tải. |
| `optimizeVideo(videoInput, options?)` | Nén video bằng FFmpeg; trả `Buffer` đã mã hoá. |
| `extractThumbnail(videoInput, timestampSec = 1.0)` | Trích một frame thành `Buffer` WebP (buffer rỗng nếu FFmpeg không tạo được frame). |
| `buildOverlay(options?)` | Tạo object overlay caption. Đồng bộ. |
| `recordPostedMoment(momentData)` | Ghi khoảnh khắc vừa đăng vào cache local `my_moments_<uid>.json`. Đồng bộ. |

Options của `post()`: `image` (đường dẫn/Buffer/Storage URL), `video`, `caption`, `noteType`, `icon`, `colors` (cặp hex), `textColor`, `isPrivate` (`false`), `recipients` (`null` = tất cả bạn bè), `autoCompress` (`true`), `priority` (`"balanced"`), `progressCallback`. Ảnh tự chuyển WebP qua `sharp`; video từ 6 MiB trở lên tự nén bằng FFmpeg (HEVC khi có `libx265` và bitrate mục tiêu từ 200 kbps trở lên, ngược lại H.264) xuống mục tiêu ~5,65 MB, và tự trích thumbnail khi không truyền ảnh. Ném `StorageUploadError` khi dữ liệu media rỗng hoặc không trích được thumbnail tự động (thường do thiếu FFmpeg). `NoteType` + `caption_presets.json` cung cấp 158 nhãn gradient.

## 7. `client.friends`

| Method | Mô tả |
|:---|:---|
| `getAllFriends()` | Tất cả bạn bè kèm thông tin hồ sơ. |
| `getGroupsAndFriends()` | Nhóm và thành viên trong nhóm. |
| `getFriendRequests()` | Lời mời đến/đi. |
| `resolveInviteTokenFromUsername(username)` | Đổi username sang invite token. |
| `fetchUserByInviteToken(inviteToken)` | Tra cứu người dùng bằng invite token. |
| `sendRequest(userUid, source = "inviteCardPopup")` / `sendRequestByUsername(username)` | Gửi lời mời kết bạn. |
| `acceptRequest(userUid)` | Chấp nhận lời mời. |
| `remove(userOrUid)` / `block(userOrUid)` / `unblock(userOrUid)` | Quản lý danh sách bạn/chặn; nhận UID, username hoặc `@username`. |
| `suggestFriends(phoneContacts)` | Gợi ý bạn bè từ danh bạ. |

## 8. `client.chat`

| Method | Mô tả |
|:---|:---|
| `getConversations()` | Danh sách cuộc trò chuyện. |
| `getMessages({ otherUserId, conversationId, fetchServer = true })` | Lịch sử với một người (lấy từ server, fallback cache local). |
| `fetchMessagesFromServer({ otherUserId, conversationId })` | Lấy tin nhắn từ Firestore và đồng bộ vào cache local. |
| `sendMessage({ receiverUid, text, momentUid })` | Gửi tin nhắn trực tiếp (hoặc khoảnh khắc khi đặt `momentUid`). |
| `sendMoment(receiverUid, momentUid, text = null)` | Chia sẻ khoảnh khắc vào chat. |
| `sendReaction(conversationId, messageId, emoji, validateReceiver = true)` | Thả một emoji hoặc tổ hợp emoji. |
| `removeReaction(conversationId, messageId)` | Gỡ cảm xúc. |
| `markAsRead({ conversationUid, otherUserId, sendReadReceipt = true })` | Đánh dấu đã đọc; `sendReadReceipt: false` = chế độ ẩn. |
| `deleteMessage(conversationUid, messageUid, validateOwnership = true)` | Thu hồi tin nhắn của bạn. |
| `recordMessage(options)` | Ghi tin nhắn vào cache local `chat_history.json`. Đồng bộ. |
| `listenRealtime(otherUserId, onMessage, options)` | Lắng nghe WebSocket, tự kết nối lại (cần `ws`). |
| `ChatModule.getSupportedReactions()` | Static; trả bản sao của 10 emoji `ReactionEmoji.OFFICIAL_PALETTE`. |

## 9. Ngoại lệ

Tất cả kế thừa `LocketError`: `AuthenticationError`, `LocketAPIError` (có `statusCode` và `responseData`), `StorageUploadError`.

## 10. Đóng gói & phát hành

```bash
npm test          # node --test tests/*.js
npm run lint      # kiểm tra cú pháp index.js và lib/
npm pack --dry-run
npm publish
```

Trước khi publish, tăng version trong `package.json`/`package-lock.json` và đồng bộ trang docs này trong cùng một lần phát hành: chuỗi version (`docs/index.html`, `docs/home.md`, `docs/getting-started/installation.md`, danh mục này EN/VI), danh mục API ở trên, `docs/api/*` và mọi hướng dẫn có hành vi thay đổi. Xem `AGENTS.md` ở thư mục gốc repo.

`package.json` khai báo `exports`, kiểu TypeScript (`index.d.ts`), từ khóa cho npm search và giấy phép PolyForm Noncommercial. Xem [tổng quan](overview-vi.md) để đọc tuyên bố miễn trừ.
