# Quy trình đóng góp

Luật kỹ thuật và phân chia module: [AGENTS.md](AGENTS.md).

## Issue và PR khác nhau thế nào

| | Issue | PR |
| --- | --- | --- |
| Trả lời | Cần làm gì, vì sao, khi nào là xong | Đã làm thế nào, kiểm tra ra sao |
| Tạo khi | Trước khi code | Khi code đã chạy được |
| Số lượng | Một việc, một người phụ trách | Gắn đúng một issue, sửa một module |

Mẫu issue: **Công việc**, **Lỗi**, **Cần chốt** (câu hỏi phải có người quyết định trước khi code).

## Nhánh

| Nhánh | Dùng để | Nhận PR từ | Cách merge |
| --- | --- | --- | --- |
| `develop` | Gom việc đang làm | Nhánh việc | Squash |
| `main` | Bản đã phát hành | Chỉ `develop` | Merge commit |

## Các bước

1. Nhận issue đã gán cho mình. Chưa có thì mở issue trước.
2. Tạo nhánh từ `develop` mới nhất. Mỗi nhánh một người làm.
3. Code, chạy `npm run lint`, `npm run typecheck`, `npm run build`.
4. Mở PR vào `develop` theo mẫu, điền đủ các mục.
5. CI đạt và chủ repo duyệt thì merge bằng squash. Đẩy thêm commit sau khi duyệt thì phải duyệt lại.

Không ai đẩy thẳng vào `develop` hay `main`. Người dự phòng của module nên xem trước để góp ý, nhưng không thay cho bước duyệt.

## Phát hành: đưa `develop` lên `main`

1. Chủ repo mở PR từ `develop` vào `main`, điền mục Thay đổi và Cách kiểm tra; không cần mục Issue và Module.
2. CI đạt thì merge bằng merge commit. Không squash, vì squash làm hai nhánh lệch lịch sử và dễ xung đột ở lần phát hành sau.

## Định nghĩa "xong"

Issue chỉ đóng khi:

- Đạt mọi ô ở mục "Tiêu chí xong" của issue.
- PR đã được duyệt, CI đạt và đã vào `develop`.
- Logic mới có test; thay đổi giao diện có ảnh trong PR.
- Tài liệu liên quan đã sửa theo, nếu cách làm khác tài liệu.

## Nhãn và hạn

| Nhóm | Nhãn | Quy tắc |
| --- | --- | --- |
| Loại việc | `type:task`, `type:bug`, `type:epic`, `type:decision` | Đúng một; mẫu issue tự gắn |
| Ưu tiên | `priority:p1` chặn việc khác, `priority:p2` cần cho mốc hiện tại, `priority:p3` có thể lùi | Đúng một |
| Phụ trách | `owner:tv1`, `owner:tv2`, `owner:tv3` | Đúng một, theo bảng module trong AGENTS.md |
| Trạng thái | `status:deferred` đã chốt lùi, chưa làm | Chỉ khi cần |

- Không tạo nhãn ngoài bảng này.
- Hạn của issue là hạn của mốc (milestone), trừ khi issue ghi hạn sớm hơn.

## Quy ước tên

| Thứ | Dạng | Ví dụ |
| --- | --- | --- |
| Nhánh | `<type>/<issue>-<module>-<việc>`, tiếng Anh, chữ thường | `feat/12-auth-login` |
| Commit | `<type>: <mô tả>` | `feat: thêm đăng nhập` |
| Tiêu đề PR | `<type>(<module>): <mô tả>` | `feat(auth): thêm đăng nhập` |

- `type`: feat, fix, refactor, docs, test, chore, perf, ci.
- `module`: 11 module trong AGENTS.md, hoặc `ui`, `infra`, `db`, `deps`, `docs`.
- Commit và PR không ghi `Co-Authored-By`, không ghi công cụ AI, không tag người.

## Giữ PR gọn

- Nên dưới 400 dòng, không tính file sinh tự động. Lớn hơn thì ghi lý do trong mục Thay đổi.
- Đổi lược đồ CSDL là một PR riêng (`db`). Cần thêm bảng ở module của mình thì mở issue cho người phụ trách `db`.
- Thêm hoặc nâng thư viện là một PR riêng (`deps`).
- Cần đổi module của người khác thì mở issue, không sửa kèm.
