
<p align="center">
  <img src="https://locket.js.org/_media/logo.svg" width="80" height="82" alt="locket.js">
</p>
<p align="center"><strong>locket.js</strong></p>


<p align="center">
  <b>Thư viện client Node.js không chính thức cho Locket Camera</b><br>
  Gọi Locket API bằng JavaScript: đăng khoảnh khắc, nhắn tin, quản lý bạn bè - không cần thiết bị iOS.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/locket.js"><img src="https://img.shields.io/npm/v/locket.js.svg?style=flat-square&color=blue" alt="npm Version"></a>
  <a href="https://www.npmjs.com/package/locket.js"><img src="https://img.shields.io/node/v/locket.js.svg?style=flat-square" alt="Node Version"></a>
  <a href="https://github.com/hmk8386/locket.js/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-PolyForm--Noncommercial--1.0.0-blue.svg?style=flat-square" alt="License PolyForm Noncommercial 1.0.0"></a>
  <a href="https://github.com/hmk8386/locket.js/stargazers"><img src="https://img.shields.io/github/stars/hmk8386/locket.js.svg?style=flat-square" alt="GitHub stars"></a>
  <a href="https://locket.js.org/#/overview"><img src="https://img.shields.io/badge/Language-English-blue.svg?style=flat-square" alt="English Docs"></a>
</p>

---

## Bản đồ tài liệu

| Bạn muốn... | Đi đến |
|:---|:---|
| **Tổng quan & cài đặt nhanh** | Đúng chỗ rồi - xem [Khởi đầu nhanh](#khởi-đầu-nhanh) |
| **Hướng dẫn tích hợp từng bước** | [INTEGRATION_VI.md](https://locket.js.org/#/INTEGRATION_VI) (VI) · [INTEGRATION.md](https://locket.js.org/#/INTEGRATION) (EN) |
| **Tra cứu toàn bộ class, method, tham số** | [FEATURES_VI.md](https://locket.js.org/#/FEATURES_VI) (VI) · [FEATURES.md](https://locket.js.org/#/FEATURES) (EN) |
| **Trang tài liệu** | [locket.js.org](https://locket.js.org/) — tài liệu có tìm kiếm toàn văn |
| **Đọc trang này bằng tiếng Anh** | [README.md](https://locket.js.org/#/overview) |

## Mục lục

- [Tổng quan](#tổng-quan)
- [Tính năng nổi bật](#tính-năng-nổi-bật)
- [Cài đặt](#cài-đặt)
- [Khởi đầu nhanh](#khởi-đầu-nhanh)
- [Tài liệu API theo module](#tài-liệu-api-theo-module)
  - [1. Xác thực & phiên (client.session)](#1-xác-thực--phiên-clientsession)
  - [2. Hồ sơ người dùng (client.user)](#2-hồ-sơ-người-dùng-clientuser)
  - [3. Khoảnh khắc & media (client.moments)](#3-khoảnh-khắc--media-clientmoments)
  - [4. Bạn bè & nhóm (client.friends)](#4-bạn-bè--nhóm-clientfriends)
  - [5. Chat & WebSocket (client.chat)](#5-chat--websocket-clientchat)
  - [6. Giả lập thiết bị & xử lý lỗi](#6-giả-lập-thiết-bị--xử-lý-lỗi)
- [Câu hỏi thường gặp](#câu-hỏi-thường-gặp)
- [Liên kết & dự án liên quan](#liên-kết--dự-án-liên-quan)
- [Bản quyền & miễn trừ](#bản-quyền--miễn-trừ)
- [Điều khoản sử dụng](#điều-khoản-sử-dụng)

---

## Tổng quan

**`locket.js`** (còn gọi là **locketjs**, **locket.js SDK** hoặc **Locket API Node.js**) là bộ SDK Node.js dịch ngược, cho phép gọi **Locket Camera API** trực tiếp từ JavaScript. Thư viện dành cho lập trình viên, người làm bot và kỹ sư tự động hóa muốn đăng ảnh/video, đọc feed, nhắn tin và quản lý bạn bè mà không cần chạy ứng dụng trên iPhone.

> **Trạng thái:** pre-1.0 (`0.0.x`). API có thể thay đổi giữa các phiên bản nhỏ. Xem [miễn trừ trách nhiệm](#bản-quyền--miễn-trừ).

Nếu bạn tìm kiếm *"locket api"*, *"locket camera api nodejs"* hay *"locket.js"* thì đây chính là repo GitHub và gói npm mang tên đó.

---

## Tính năng nổi bật

- **Giả lập iOS thực tế** - định danh phần cứng iPhone (iPhone 13 → iPhone 15 Pro), bundle ID `com.locket.Locket`, Firebase GMPID và payload analytics Protobuf.
- **Tự làm mới token** - Firebase JWT `idToken` được gia hạn tự động trước khi hết hạn.
- **Xử lý media thông minh** - ảnh chuyển sang `.webp` qua `sharp`, upload bằng giao thức Google Cloud Storage Resumable; video từ 6 MiB trở lên tự nén bằng FFmpeg (HEVC khi có `libx265` và bitrate mục tiêu từ 200 kbps trở lên, ngược lại H.264) xuống mục tiêu ~5,65 MB.
- **Chat thời gian thực** - lắng nghe tin nhắn qua `wss://api.locketcamera.com/wss_v2/chat`, tự kết nối lại.
- **158 caption preset** - nhãn gradient `NoteType`, tự chọn icon và màu.
- **Lỗi có kiểu rõ ràng** - `AuthenticationError`, `StorageUploadError`, `LocketAPIError`.

---

## Cài đặt

```bash
npm install locket.js
```

Cài từ mã nguồn:

```bash
git clone https://github.com/hmk8386/locket.js.git
cd locket.js
npm install
```

Yêu cầu **Node.js >= 18**. `sharp` và `ws` được cài sẵn như dependency của package (`sharp` chuyển ảnh sang WebP — SDK tự dùng bytes gốc nếu không tải được `sharp`; `ws` chỉ dùng cho `listenRealtime()`). Nén video và trích thumbnail dùng FFmpeg, được đóng gói mặc định qua optional dependency `ffmpeg-static` (SDK cũng tự nhận `ffmpeg` hệ thống trên PATH).

---

## Khởi đầu nhanh

```js
const { LocketClient } = require("locket.js");

(async () => {
  // Tự đọc session từ file nếu có
  const client = new LocketClient({ sessionPath: "locket.js_session.json" });

  // Chỉ cần đăng nhập lần đầu
  if (!client.isAuthenticated()) {
    await client.login("you@example.com", "your_password");
  }

  const profile = await client.user.getProfile();
  console.log(`Đang đăng nhập: ${profile.first_name} ${profile.last_name} (@${profile.username})`);

  // Đăng ảnh kèm caption
  const moment = await client.moments.post({
    image: "daily_snapshot.jpg",
    caption: "Chụp bằng locket.js ✨",
    isPrivate: false,
  });
  console.log("Đã đăng:", moment.canonical_uid);
})().catch(console.error);
```

Session được lưu dưới dạng JSON trên đĩa (quyền `0600` trên hệ không phải Windows), nên các lần chạy sau không phải nhập lại mật khẩu.

---

## Tài liệu API theo module

Method của module trả về `Promise`, trừ các hàm đồng bộ được ghi chú trong tài liệu API (`buildOverlay()`, `recordPostedMoment()` và `recordMessage()` là đồng bộ). Client có 4 module chính: `client.user`, `client.moments`, `client.friends`, `client.chat`.

### 1. Xác thực & phiên (`client.session`)

```js
await client.login("you@example.com", "your_password"); // đăng nhập Firebase
client.isAuthenticated();                               // kiểm tra trạng thái
await client.session.refresh();                          // ép làm mới token
console.log(client.session.uid);                         // UID tài khoản
```

### 2. Hồ sơ người dùng (`client.user`)

```js
const me = await client.user.getProfile();
const other = await client.user.getProfile("TARGET_USER_UID");
const byName = await client.user.getProfileByUsername("friend_username");

await client.user.updateName("Lam", "Dev");
await client.user.updateBirthdate("2006-04-21");
await client.user.updateAvatar("avatar.jpg");
await client.user.syncClientData({ pushNotifications: true });
```

### 3. Khoảnh khắc & media (`client.moments`)

```js
const { LocketClient, NoteType } = require("locket.js");

// Ảnh kèm nhãn preset
await client.moments.post({
  image: "photo.jpg",
  noteType: NoteType.FLEX_DEN_HOI_THO_CUOI,
  isPrivate: false,
});

// Tự phối caption, icon và gradient
await client.moments.post({
  image: "photo.jpg",
  caption: "Coding with AI",
  icon: "⚡",
  colors: ["#FF416C", "#8A2387"],
});

// Video (tự nén xuống dưới 6 MiB; HEVC nếu có và bitrate cho phép, ngược lại H.264; tự trích thumbnail)
await client.moments.post({ video: "clip.mp4", noteType: NoteType.MUSIC });

// Feed, phân trang & tương tác
const feed = await client.moments.getLatest();
const { moments, nextPageToken } = await client.moments.getMoments({ limit: 20 });
const views = await client.moments.getViews(momentUid);
await client.moments.react(momentUid, "❤️");
await client.moments.comment(momentUid, friendUid, "Ảnh đẹp quá!");
await client.moments.markAsViewed(momentUid);
await client.moments.delete(momentUid);
```

### 4. Bạn bè & nhóm (`client.friends`)

```js
const friends = await client.friends.getAllFriends();
const groups = await client.friends.getGroupsAndFriends();
const token = await client.friends.resolveInviteTokenFromUsername("friend_username");

await client.friends.sendRequestByUsername("friend_username");
await client.friends.acceptRequest("TARGET_USER_UID");
await client.friends.remove("TARGET_USER_UID");
await client.friends.block("TARGET_USER_UID");
await client.friends.unblock("TARGET_USER_UID");
```

### 5. Chat & WebSocket (`client.chat`)

```js
await client.chat.sendMessage({ receiverUid: "FRIEND_UID", text: "Chào bạn! ❤️" });
await client.chat.sendMoment("FRIEND_UID", "MOMENT_UID", "Xem cái này!");

const conversations = await client.chat.getConversations();
const messages = await client.chat.getMessages({ otherUserId: "FRIEND_UID" });
await client.chat.sendReaction(conversationId, messageId, "🔥🥰");
await client.chat.markAsRead({ conversationUid, sendReadReceipt: false }); // chế độ "ghost"

await client.chat.listenRealtime("FRIEND_UID", (msg) => console.log("Tin nhắn mới:", msg));
```

### 6. Giả lập thiết bị & xử lý lỗi

```js
const { LocketClient, DeviceProfile } = require("locket.js");

const device = new DeviceProfile({
  modelName: "iPhone 15 Pro",
  hardwareModel: "iPhone16,1",
  iosVersion: "18.1.0",
  appVersion: "2.68.0",
});
const client = new LocketClient({ sessionPath: "session.json", device });

const { AuthenticationError, LocketAPIError } = require("locket.js");
try {
  await client.login("you@example.com", "sai_mat_khau");
} catch (err) {
  if (err instanceof AuthenticationError) console.error("Đăng nhập thất bại:", err.message);
  else if (err instanceof LocketAPIError) console.error(`API lỗi HTTP ${err.statusCode}`);
  else throw err;
}
```

---

## Câu hỏi thường gặp

### locket.js là gì?

`locket.js` là SDK Node.js không chính thức cho Locket Camera API, phát hành trên [npm](https://www.npmjs.com/package/locket.js) và [GitHub](https://github.com/hmk8386/locket.js). Nó giúp tự động hóa các thao tác trên tài khoản Locket từ Node.js.

### Locket có API chính thức không?

Locket Camera không công bố API công khai cho bên thứ ba. Thư viện này dịch ngược từ ứng dụng di động, **không** liên kết hay được bảo trợ bởi Locket Camera, Inc., và API riêng có thể thay đổi bất kỳ lúc nào.

### Dùng Locket API trong Node.js thế nào?

`npm install locket.js`, khởi tạo `LocketClient`, đăng nhập một lần rồi gọi các module `client.user`, `client.moments`, `client.friends`, `client.chat`. Xem [khởi đầu nhanh](#khởi-đầu-nhanh) và [hướng dẫn tích hợp](https://locket.js.org/#/INTEGRATION_VI).

### Có an toàn không?

Thư viện giả lập client iPhone để gọi cùng backend với ứng dụng, nhưng **không đảm bảo tài khoản không bao giờ bị hệ thống gắn cờ**. Hãy dùng có trách nhiệm và tuân thủ điều khoản của Locket.

---

## Liên kết & dự án liên quan

- **npm:** [npmjs.com/package/locket.js](https://www.npmjs.com/package/locket.js)
- **GitHub:** [github.com/hmk8386/locket.js](https://github.com/hmk8386/locket.js)
- **Issues:** [github.com/hmk8386/locket.js/issues](https://github.com/hmk8386/locket.js/issues)
- **Trang docs:** [locket.js.org](https://locket.js.org/)
- [locketlam](https://github.com/leanhminh2104/locketlam) - bản Python gốc (được chủ dự án đồng ý để mình port sang Node.js).

> Nếu locket.js hữu ích với bạn, hãy **star repo trên GitHub** để nhiều người tìm thấy hơn khi search "locket api" hoặc "locket.js". ⭐

---

## Bản quyền & miễn trừ

Bản quyền © 2026 **Hmk8386**. Phát hành theo [PolyForm Noncommercial License 1.0.0](https://github.com/hmk8386/locket.js/blob/main/LICENSE). Các bản fork, bản sao và bản đã sửa đổi phải giữ lại các dòng `Required Notice` của LICENSE, ghi công Hmk8386 là tác giả gốc của locket.js, dẫn link tới dự án gốc, và nêu rõ đây là bản sửa đổi từ locket.js.

Thư viện là dự án mã nguồn mở dịch ngược phục vụ mục đích học tập và tương tác; **không** thuộc quyền sở hữu, liên kết hoặc được bảo trợ bởi Locket Camera, Inc. API riêng có thể thay đổi hoặc ngừng hoạt động bất kỳ lúc nào. Sử dụng có trách nhiệm và tuân thủ điều khoản dịch vụ của bên thứ ba.

## Điều khoản sử dụng

Khi sử dụng package này, bạn đồng ý với [Điều khoản sử dụng](https://github.com/hmk8386/locket.js/blob/main/TERMS_OF_USE.md) (EN/VI), bên cạnh [LICENSE](https://github.com/hmk8386/locket.js/blob/main/LICENSE). Cụ thể: chỉ dùng tài khoản được ủy quyền của chính bạn, giữ bí mật tệp phiên/token, và chấp nhận rằng không client không chính thức nào đảm bảo được tài khoản sẽ không bị gắn cờ hay khóa.
