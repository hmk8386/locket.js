# locket.js - Hướng dẫn tích hợp (Tiếng Việt)

> **File này dùng để làm gì?** Hướng dẫn từng bước để gọi **Locket Camera API** bằng `locket.js` trong ứng dụng hoặc bot Node.js. Tra cứu đầy đủ method xem [FEATURES_VI.md](FEATURES_VI.md); tổng quan xem [tổng quan](overview-vi.md).

| Tài liệu | Ngôn ngữ | Vai trò |
|:---|:---|:---|
| [INTEGRATION.md](INTEGRATION.md) | English | Bản chính |
| [INTEGRATION_VI.md](INTEGRATION_VI.md) | Tiếng Việt | Bản phụ |

---

## Mục lục

1. [Cài đặt](#1-cài-đặt)
2. [Đăng nhập & phiên làm việc](#2-đăng-nhập--phiên-làm-việc)
3. [Giả lập thiết bị iOS](#3-giả-lập-thiết-bị-ios)
4. [Đăng ảnh & caption](#4-đăng-ảnh--caption)
5. [Đăng video](#5-đăng-video)
6. [Feed & tương tác](#6-feed--tương-tác)
7. [Bạn bè & chặn](#7-bạn-bè--chặn)
8. [Chat & WebSocket real-time](#8-chat--websocket-real-time)
9. [Xử lý lỗi](#9-xử-lý-lỗi)
10. [Bước tiếp theo](#10-bước-tiếp-theo)

---

## 1. Cài đặt

```bash
npm install locket.js
```

Yêu cầu **Node.js >= 18**. `sharp` và `ws` được cài sẵn như dependency của package (`sharp` chuyển ảnh sang WebP, tự dùng bytes gốc nếu không tải được; `ws` chỉ dùng cho chat real-time). Nén video và trích thumbnail cần thêm FFmpeg.

Cài từ mã nguồn:

```bash
git clone https://github.com/hmk8386/locket.js.git
cd locket.js
npm install
```

## 2. Đăng nhập & phiên làm việc

```js
const { LocketClient } = require("locket.js");

(async () => {
  const client = new LocketClient({ sessionPath: "session.json" });

  if (!client.isAuthenticated()) {
    await client.login("user@example.com", "password123");
  }

  console.log("UID:", client.session.uid);
})().catch(console.error);
```

Session (kèm profile thiết bị) được lưu thành JSON và tự đọc lại ở lần chạy sau - bạn chỉ đăng nhập một lần. Token tự làm mới ngầm; gọi `await client.session.refresh()` nếu muốn ép làm mới ngay.

## 3. Giả lập thiết bị iOS

Mặc định client giả lập ngẫu nhiên iPhone đời mới (iPhone 13 → iPhone 15 Pro). Truyền `DeviceProfile` khi cần tự kiểm soát:

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
  buildNumber: "2523",
});

const client = new LocketClient({ sessionPath: "session.json", device });
console.log("User-Agent:", device.userAgent);

// Sau này: client.setDevice({ autoEmulate: true }); để về chế độ tự động
```

## 4. Đăng ảnh & caption

```js
const { NoteType } = require("locket.js");

// Nhãn gradient có sẵn
await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.FLEX_DEN_HOI_THO_CUOI,
  isPrivate: false,
});

// Tự đặt caption, icon, dải màu
await client.moments.post({
  image: "photo.jpg",
  caption: "Cuối tuần dạo phố ☕",
  icon: "✨",
  colors: ["#FF512F", "#DD2476"],
  textColor: "#FFFFFFE6",
});
```

Ảnh tự chuyển sang WebP qua `sharp` rồi upload bằng giao thức resumable của Google Cloud Storage.

## 5. Đăng video

```js
await client.moments.post({
  video: "clip.mp4",     // tự trích thumbnail
  noteType: NoteType.MUSIC,
  caption: "Hậu trường",
});
```

Video từ 6 MiB trở lên tự nén bằng FFmpeg xuống mục tiêu ~5,65 MB — HEVC (H.265) khi bản FFmpeg có `libx265`, bitrate mục tiêu từ 200 kbps trở lên và giữ nguyên độ phân giải gốc (mặc định), ngược lại H.264. FFmpeg được đóng gói mặc định qua optional dependency `ffmpeg-static` (SDK cũng tự nhận binary hệ thống). Nếu không có binary nào, `post({ video })` ném `StorageUploadError` trừ khi bạn truyền thumbnail qua `image`.

## 6. Feed & tương tác

```js
const feed = await client.moments.getLatest();

const { moments, nextPageToken } = await client.moments.getMoments({ limit: 20 });
const page2 = await client.moments.getMoments({ limit: 20, pageToken: nextPageToken });

await client.moments.react(momentUid, "❤️");
await client.moments.comment(momentUid, friendUid, "Ảnh đẹp quá!");
await client.moments.markAsViewed(momentUid);

const views = await client.moments.getViews(momentUid);
console.log("Lượt xem:", views.count);
```

## 7. Bạn bè & chặn

```js
const friends = await client.friends.getAllFriends();
const groups = await client.friends.getGroupsAndFriends();

const inviteToken = await client.friends.resolveInviteTokenFromUsername("friend_username");
await client.friends.sendRequestByUsername("friend_username");
await client.friends.acceptRequest("TARGET_UID");

await client.friends.block("TARGET_UID");
await client.friends.unblock("TARGET_UID");
await client.friends.remove("TARGET_UID");
```

## 8. Chat & WebSocket real-time

```js
// Gửi tin nhắn hoặc chia sẻ khoảnh khắc
await client.chat.sendMessage({ receiverUid: "FRIEND_UID", text: "Chào bạn! ❤️" });
await client.chat.sendMoment("FRIEND_UID", "MOMENT_UID", "Xem cái này");

// Hộp thư & lịch sử
const conversations = await client.chat.getConversations();
const messages = await client.chat.getMessages({ otherUserId: "FRIEND_UID" });

// Cảm xúc & đã đọc
await client.chat.sendReaction(conversationId, messageId, "🔥🥰");
await client.chat.removeReaction(conversationId, messageId);
await client.chat.markAsRead({ conversationUid, sendReadReceipt: false }); // chế độ ẩn

// Lắng nghe tin nhắn mới (tự kết nối lại; cần `ws`)
await client.chat.listenRealtime("FRIEND_UID", (msg) => console.log("Tin nhắn mới:", msg));
```

## 9. Xử lý lỗi

```js
const { AuthenticationError, LocketAPIError, StorageUploadError } = require("locket.js");

try {
  await client.login("user@example.com", "sai_mat_khau");
} catch (err) {
  if (err instanceof AuthenticationError) console.error("Sai thông tin đăng nhập:", err.message);
  else if (err instanceof LocketAPIError) console.error(`HTTP ${err.statusCode}:`, err.message);
  else if (err instanceof StorageUploadError) console.error("Upload thất bại:", err.message);
  else throw err;
}
```

## 10. Bước tiếp theo

- Xem [danh mục API đầy đủ](FEATURES_VI.md) · [English](FEATURES.md).
- Xem [khởi đầu nhanh](overview-vi.md#khởi-đầu-nhanh) trong README.
- Báo lỗi / yêu cầu tính năng tại [GitHub Issues](https://github.com/hmk8386/locket.js/issues).

> locket.js là dự án dịch ngược không chính thức, **không** liên kết với Locket Camera, Inc. Hãy sử dụng có trách nhiệm và tuân thủ điều khoản của nền tảng.
