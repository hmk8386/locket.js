# locket.js — Danh mục API đầy đủ (Tiếng Việt)

> **File này dùng để làm gì?** Đây là tài liệu tham khảo API của SDK Node.js phiên bản `0.0.x`: toàn bộ class, method, tham số và giá trị trả về. Mới bắt đầu? Đọc [README_VI.md](../README_VI.md); cần ví dụ từng bước? Đọc [INTEGRATION_VI.md](INTEGRATION_VI.md).

| Nếu bạn muốn... | Đi đến |
|:---|:---|
| Tổng quan, cài đặt & khởi đầu nhanh | [README_VI.md](../README_VI.md) (VI) · [README.md](../README.md) (EN) |
| Hướng dẫn tích hợp từng bước | [INTEGRATION_VI.md](INTEGRATION_VI.md) (VI) · [INTEGRATION.md](INTEGRATION.md) (EN) |
| Bản tiếng Anh của danh mục này | [FEATURES.md](FEATURES.md) |

> **Phiên bản:** 0.0.4 · **Gói npm:** [locket.js](https://www.npmjs.com/package/locket.js) · **Giấy phép:** PolyForm-Noncommercial-1.0.0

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
│   ├── .user     -> UserModule     (hồ sơ & cài đặt)
│   ├── .moments  -> MomentsModule  (media, feed, cảm xúc)
│   ├── .friends  -> FriendsModule  (bạn bè, nhóm, chặn)
│   └── .chat     -> ChatModule     (tin nhắn & WebSocket)
└── index.js xuất tất cả các lớp trên, NoteType và ReactionEmoji
```

Trừ khi ghi chú khác, mọi method đều `async`. Thư viện dùng CommonJS: `const { LocketClient } = require("locket.js");`

## 2. `LocketClient`

| Thành viên | Chữ ký | Mô tả |
|:---|:---|:---|
| constructor | `new LocketClient({ sessionPath, device })` | Tạo client; tự đọc session từ `sessionPath` nếu có. |
| `login` | `await client.login(email, password)` | Đăng nhập Firebase và lưu session. |
| `isAuthenticated` | `client.isAuthenticated()` | `true` khi có session hợp lệ. |
| `setDevice` | `client.setDevice(options)` | Thay profile thiết bị (nhận `DeviceProfile` hoặc object options). |
| `postApi` | `await client.postApi(endpoint, payload, options)` | Gọi trực tiếp endpoint backend khi chưa có wrapper. |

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
| `userAgent` | getter | User-Agent chuẩn iOS. |
| `analyticsData` | getter | Cờ thử nghiệm Protobuf và metadata client. |
| `defaultHeaders` | getter | Header gồm `x-ios-bundle-identifier`. |
| `setCustomDevice(options)` | method | Chuyển sang thiết bị tự định nghĩa. |
| `enableAutoEmulation()` | method | Chuyển lại chế độ tự động. |
| `toDict()` | method | Chuyển đổi sang object để lưu session. |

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
| `getViews(momentUid)` | Số lượt xem và danh sách người xem. |
| `react(momentUid, reaction)` | Thả cảm xúc emoji. |
| `comment(momentUid, receiverUid, text)` | Bình luận (gửi dưới dạng tin nhắn chat). |
| `markAsViewed(momentUid)` | Đánh dấu đã xem. |
| `delete(momentUid)` | Xóa khoảnh khắc của bạn. |
| `getFilters()` | Danh sách filter có sẵn. |
| `getRollcallPosts(weekOfYear, year)` | Bài banner rollcall. |

Options của `post()`: `image` (đường dẫn/Buffer/Storage URL), `video`, `caption`, `icon`, `colors` (cặp hex), `textColor`, `noteType`, `isPrivate`, `recipients`. Ảnh tự chuyển WebP qua `sharp`; video tự nén HEVC dưới 6 MB và tự trích thumbnail. `NoteType` + `caption_presets.json` cung cấp 158+ nhãn gradient.

## 7. `client.friends`

| Method | Mô tả |
|:---|:---|
| `getAllFriends()` | Tất cả bạn bè kèm thông tin hồ sơ. |
| `getGroupsAndFriends()` | Nhóm và thành viên trong nhóm. |
| `getFriendRequests()` | Lời mời đến/đi. |
| `resolveInviteTokenFromUsername(username)` | Đổi username sang invite token. |
| `fetchUserByInviteToken(inviteToken)` | Tra cứu người dùng bằng invite token. |
| `sendRequest(userUid, source)` / `sendRequestByUsername(username)` | Gửi lời mời kết bạn. |
| `acceptRequest(userUid)` | Chấp nhận lời mời. |
| `remove(userUid)` / `block(userUid)` / `unblock(userUid)` | Quản lý danh sách bạn/chặn. |
| `suggestFriends(phoneContacts)` | Gợi ý bạn bè từ danh bạ. |

## 8. `client.chat`

| Method | Mô tả |
|:---|:---|
| `getConversations()` | Danh sách cuộc trò chuyện. |
| `getMessages({ otherUserId })` | Lịch sử với một người (cache local + gọi server). |
| `sendMessage({ receiverUid, text })` | Gửi tin nhắn trực tiếp. |
| `sendMoment(receiverUid, momentUid, text)` | Chia sẻ khoảnh khắc vào chat. |
| `sendReaction(conversationId, messageId, emoji)` | Thả một emoji hoặc tổ hợp emoji. |
| `removeReaction(conversationId, messageId)` | Gỡ cảm xúc. |
| `markAsRead({ conversationUid, sendReadReceipt })` | Đánh dấu đã đọc; `false` = chế độ ẩn. |
| `deleteMessage(conversationUid, messageUid)` | Thu hồi tin nhắn của bạn. |
| `listenRealtime(otherUserId, onMessage, options)` | Lắng nghe WebSocket, tự kết nối lại (cần `ws`). |

## 9. Ngoại lệ

Tất cả kế thừa `LocketError`: `AuthenticationError`, `LocketAPIError` (có `statusCode` và `responseData`), `StorageUploadError`.

## 10. Đóng gói & phát hành

```bash
npm test          # node --test tests/*.js
npm run lint      # kiểm tra cú pháp index.js và lib/
npm pack --dry-run
npm publish
```

`package.json` khai báo `exports`, kiểu TypeScript (`index.d.ts`), từ khóa cho npm search và giấy phép PolyForm Noncommercial. Xem [README_VI.md](../README_VI.md) để đọc tuyên bố miễn trừ.
