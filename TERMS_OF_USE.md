# Terms of Use — locket.js

_Last updated: 2026-12-09_

These Terms of Use govern your use of the **locket.js** package and source
code (the "Software"). By installing, downloading, or using the Software,
you agree to these terms and to the
[PolyForm Noncommercial License 1.0.0](LICENSE), which governs the copyright
license for the Software. If you do not agree, do not use the Software.

## 1. Unofficial project

locket.js is an unofficial, reverse-engineered project created for
educational and interoperability purposes. It is **not** endorsed by,
associated with, or affiliated with Locket Camera, Inc. "Locket" and related
marks belong to their respective owners. Nothing in these terms grants you
any rights in Locket's services, trademarks, or private APIs.

## 2. Provided "as is"

The Software is provided **as is**, without warranty of any kind and with
no service-level agreement (SLA). The private Locket API surface it relies
on may change, degrade, or stop working at any time without notice. The
maintainer has no obligation to maintain, support, or keep the Software
compatible with future versions of the Locket app or backend.

## 3. Your account, your responsibility

- Use only accounts that you own, or that you are expressly authorized to
  access. Never log in with another person's credentials without their
  clear permission.
- You are solely responsible for your credentials and for any session file
  the Software writes (e.g. `locket.js_session.json`), which contains your
  `idToken` and `refreshToken`. Keep it secret, restrict its permissions,
  and never commit it to version control or share it.
- This Software emulates an iPhone client and automates actions against
  Locket's backend. **No unofficial client can guarantee that an account
  will not be flagged, restricted, rate-limited, or banned.** You accept
  that risk. The maintainer is not liable for any account suspension,
  termination, or data loss resulting from your use.

## 4. Acceptable use

You must comply with the [LICENSE](LICENSE) — the Software is licensed for
noncommercial purposes only.

If you fork, copy, redistribute, or modify the Software, you must retain
the `Required Notice:` lines in the [LICENSE](LICENSE), credit **Hmk8386**
as the original author of locket.js, link to the original project
(https://github.com/hmk8386/locket.js), and state that your copy is modified
from locket.js. Removing or obscuring those notices is not permitted.
Under the LICENSE's Violations clause, a first violation can be cured
within 32 days of written notice; otherwise your licenses end immediately.

You must not use the Software to:

- send spam or unsolicited bulk/automated messages, friend requests, or
  moments;
- scrape, harvest, or mass-collect profiles, moments, messages, or other
  data belonging to other users beyond what is necessary for your own
  authorized use;
- impersonate any person or entity, or misrepresent your affiliation with
  any person or entity;
- circumvent rate limits, access controls, or security measures, or evade
  bans and enforcement actions;
- violate any applicable law or regulation.

## 5. Third-party terms

Your use of Locket's backend remains subject to Locket Camera, Inc.'s own
terms of service and community guidelines. **These terms do not authorize
you to violate Locket's terms**, and they do not transfer any of that risk
to the maintainer. You are liable for your own use of the Software and for
any application or service you build on top of it.

## 6. Data handling

The Software is a client-side library: it runs locally and sends the data
you direct it to (credentials, media, messages) **directly to Locket /
Firebase / Google Cloud endpoints** as part of the API calls you initiate.
The maintainer does not receive, store, or process your credentials, tokens,
or media through this package. How Locket and those providers handle that
data is governed by their own policies, not by these terms. If you deploy
the Software as part of a hosted service, you are responsible for that
service's own terms and privacy policy.

## 7. Limitation of liability

To the maximum extent permitted by law, the maintainer shall not be liable
for any direct, indirect, incidental, consequential, or special damages —
including account loss, lost profits, or lost data — arising from your use
of, or inability to use, the Software. This is in addition to the
"No Liability" clause in the [LICENSE](LICENSE).

## 8. Changes

The maintainer may change these terms, the Software, or discontinue the
project at any time without notice. Continued use of the Software after a
change constitutes acceptance of the updated terms.

---

# Điều khoản sử dụng — locket.js

_Cập nhật lần cuối: 2026-12-09_

Điều khoản này áp dụng cho việc bạn sử dụng package và mã nguồn
**locket.js** ("Phần mềm"). Khi cài đặt, tải xuống hoặc sử dụng Phần mềm,
bạn đồng ý với các điều khoản này và với
[PolyForm Noncommercial License 1.0.0](LICENSE) — văn bản quy định quyền
bản quyền đối với Phần mềm. Nếu không đồng ý, vui lòng không sử dụng Phần mềm.

## 1. Dự án không chính thức

locket.js là một dự án không chính thức, được dịch ngược (reverse-engineer)
nhằm mục đích học tập và tương tác hệ thống. Dự án **không** được bảo trợ,
liên kết hay xác nhận bởi Locket Camera, Inc. Nhãn hiệu "Locket" và các dấu
hiệu liên quan thuộc về chủ sở hữu của chúng. Các điều khoản này không cấp
cho bạn bất kỳ quyền nào đối với dịch vụ, thương hiệu hay API riêng của Locket.

## 2. Cung cấp "nguyên trạng"

Phần mềm được cung cấp **nguyên trạng**, không có bất kỳ bảo hành nào và
không kèm cam kết mức dịch vụ (SLA). Bề mặt API riêng của Locket mà Phần
mềm dựa vào có thể thay đổi, suy giảm hoặc ngừng hoạt động bất kỳ lúc nào
mà không cần báo trước. Người duy trì không có nghĩa vụ duy trì, hỗ trợ
hay giữ Phần mềm tương thích với các phiên bản tương lai của ứng dụng
hoặc backend Locket.

## 3. Tài khoản của bạn, trách nhiệm của bạn

- Chỉ sử dụng các tài khoản thuộc sở hữu của bạn, hoặc tài khoản bạn được
  ủy quyền rõ ràng để truy cập. Không bao giờ đăng nhập bằng thông tin đăng
  nhập của người khác khi chưa được phép rõ ràng.
- Bạn hoàn toàn chịu trách nhiệm về thông tin đăng nhập và bất kỳ tệp
  phiên (session) nào Phần mềm ghi ra (ví dụ `locket.js_session.json`) —
  tệp này chứa `idToken` và `refreshToken` của bạn. Hãy giữ bí mật, giới
  hạn quyền truy cập, và tuyệt đối không commit lên hệ thống quản lý mã
  nguồn hay chia sẻ cho người khác.
- Phần mềm giả lập client iPhone và tự động hóa các thao tác với backend
  của Locket. **Không có client không chính thức nào đảm bảo tài khoản sẽ
  không bị gắn cờ, hạn chế, giới hạn tốc độ hoặc khóa.** Bạn tự chấp nhận
  rủi ro đó. Người duy trì không chịu trách nhiệm cho bất kỳ việc đình chỉ,
  khóa tài khoản hay mất dữ liệu nào phát sinh từ quá trình bạn sử dụng.

## 4. Sử dụng hợp lệ

Bạn phải tuân thủ [LICENSE](LICENSE) — Phần mềm chỉ được cấp phép cho mục
đích phi thương mại.

Nếu bạn fork, sao chép, phân phối lại hoặc sửa đổi Phần mềm, bạn phải giữ
lại các dòng `Required Notice:` trong [LICENSE](LICENSE), ghi công
**Hmk8386** là tác giả gốc của locket.js, dẫn link tới dự án gốc
(https://github.com/hmk8386/locket.js), và nêu rõ bản sao của bạn là bản
đã sửa đổi từ locket.js. Việc gỡ bỏ hoặc che giấu các thông báo này là
không được phép. Theo điều khoản Violations trong LICENSE, vi phạm lần
đầu có thể được khắc phục trong vòng 32 ngày kể từ khi nhận thông báo bằng
văn bản; nếu không, quyền sử dụng của bạn chấm dứt ngay lập tức.

Bạn không được dùng Phần mềm để:

- gửi spam hoặc tin nhắn, lời mời kết bạn, moments hàng loạt/tự động
  không mong muốn;
- thu thập, cào (scrape) hoặc thu thập hàng loạt hồ sơ, moments, tin nhắn
  hay dữ liệu của người dùng khác vượt quá mức cần thiết cho việc sử dụng
  được ủy quyền của chính bạn;
- mạo danh bất kỳ cá nhân hay tổ chức nào, hoặc xuyên tạc mối liên hệ của
  bạn với bất kỳ cá nhân hay tổ chức nào;
- vượt qua giới hạn tốc độ, cơ chế kiểm soát truy cập hay biện pháp bảo
  mật, hoặc né tránh việc khóa tài khoản và các biện pháp xử lý;
- vi phạm bất kỳ luật lệ hay quy định hiện hành nào.

## 5. Điều khoản của bên thứ ba

Việc bạn sử dụng backend của Locket vẫn chịu sự điều chỉnh bởi điều khoản
dịch vụ và quy tắc cộng đồng của chính Locket Camera, Inc. **Các điều
khoản này không cho phép bạn vi phạm điều khoản của Locket**, cũng không
chuyển bất kỳ rủi ro nào trong số đó sang người duy trì. Bạn chịu trách
nhiệm pháp lý về việc mình sử dụng Phần mềm và về bất kỳ ứng dụng hay dịch
vụ nào bạn xây dựng trên nền tảng này.

## 6. Xử lý dữ liệu

Phần mềm là thư viện chạy phía client: nó chạy cục bộ và gửi dữ liệu bạn
chỉ định (thông tin đăng nhập, media, tin nhắn) **trực tiếp tới các điểm
cuối của Locket / Firebase / Google Cloud** trong các lời gọi API do bạn
khởi tạo. Người duy trì không tiếp nhận, lưu trữ hay xử lý thông tin đăng
nhập, token hay media của bạn thông qua package này. Cách Locket và các
nhà cung cấp đó xử lý dữ liệu được điều chỉnh bởi chính sách của họ, không
phải bởi các điều khoản này. Nếu bạn triển khai Phần mềm trong một dịch vụ
hosted, bạn chịu trách nhiệm về điều khoản sử dụng và chính sách quyền
riêng tư của dịch vụ đó.

## 7. Giới hạn trách nhiệm

Trong phạm vi tối đa pháp luật cho phép, người duy trì không chịu trách
nhiệm cho bất kỳ thiệt hại trực tiếp, gián tiếp, ngẫu nhiên, hệ quả hoặc
đặc biệt nào — bao gồm mất tài khoản, mất lợi nhuận hay mất dữ liệu —
phát sinh từ việc bạn sử dụng hoặc không thể sử dụng Phần mềm. Điều này áp
dụng bổ sung cho điều khoản "No Liability" trong [LICENSE](LICENSE).

## 8. Thay đổi

Người duy trì có thể thay đổi các điều khoản này, Phần mềm, hoặc ngừng dự
án bất kỳ lúc nào mà không cần báo trước. Việc tiếp tục sử dụng Phần mềm
sau khi điều khoản thay đổi được coi là chấp nhận điều khoản mới.
