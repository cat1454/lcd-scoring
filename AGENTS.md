# Luật làm việc của repo lcd-scoring

Web chấm điểm thi đua Liên chi đoàn (LCĐ): LCĐ kê khai, dán link minh chứng, tự chấm; Đoàn trường thẩm định, phản hồi, công bố xếp loại.
Quy trình issue, nhánh, PR: [CONTRIBUTING.md](CONTRIBUTING.md).

## Khi tài liệu mâu thuẫn

Theo thứ tự: `docs/quyet-dinh-da-chot.md` > `docs/dac-ta-cong-nghe.md` > `docs/phan-tich-yeu-cau.md` > `docs/ke-hoach-nhom-3-nguoi.md`.
Không tự chọn khi vẫn chưa rõ: mở issue mẫu "Cần chốt" rồi dừng phần đó.

## Không được làm

- Không nhận hay lưu file minh chứng (S3, MinIO, upload). Chỉ lưu link Google Drive, kiểm tra bằng `src/lib/minh-chung.ts`.
- Không thêm vai trò ngoài 2 cấp Đoàn trường và LCĐ. Bản đầu không có màn giao cán bộ thẩm định.
- Không tự đăng ký tài khoản, không đăng nhập Google. Đoàn trường chỉ có một tài khoản dùng chung.
- Không viết cứng quy tắc chấm. Tổng 43 điều kiện, 180 điểm do hệ thống tự cộng; các mục Q, C, L là cấu hình.
- Không tự đặt mức trừ điểm (Q6).
- Không sửa, xóa nhật ký. Mọi thay đổi điểm, trạng thái, cấu hình ghi: ai, lúc nào, giá trị cũ, mới, lý do.
- Không chỉ ẩn nút để phân quyền. Kiểm tra ở máy chủ; LCĐ chỉ đọc được hồ sơ của mình.
- Không code việc gắn nhãn `type:decision` hoặc `status:deferred`.

## Module

Mỗi module một thư mục trong `src/modules/`, một người làm trọn cả xử lý lẫn giao diện.

| Module | Việc | Phụ trách |
| --- | --- | --- |
| `auth` | Đăng nhập, tài khoản, phân quyền | TV1 |
| `audit` | Nhật ký thay đổi | TV1 |
| `criteria` | Kỳ đánh giá, bộ tiêu chí, nhập Excel | TV1 |
| `ranking` | Tổng hợp, xếp loại, xếp hạng | TV1 |
| `scoring` | Tính điểm K1–K10; hàm thuần, không đụng CSDL | TV2 |
| `review` | Thẩm định, thưởng, trừ | TV2 |
| `external-data` | Nhập số liệu ngoài | TV2 |
| `reports` | Xuất Excel, PDF | TV2 |
| `submissions` | Kê khai, link minh chứng, tự chấm | TV3 |
| `plans` | Đăng ký kế hoạch (lùi, không làm trong bản đầu) | TV3 |
| `appeals` | Phúc khảo (lùi, không làm trong bản đầu) | TV3 |

Ngoài module: `src/components/` (`ui`) TV3; `src/prisma/` (`db`), Docker và CI (`infra`) TV1.

## Code

- `src/app/` chỉ có trang mỏng gọi vào module.
- Dùng module khác qua `@/modules/<tên>` (file `index.ts`); trong cùng module dùng đường dẫn tương đối. Không phụ thuộc vòng.
- Chỉ đưa vào `src/lib/` khi có từ 2 module dùng.
- Đặt tên trong code bằng tiếng Anh: biến, hàm, kiểu, component, trường dữ liệu, giá trị cố định. Giữ tiếng Việt cho chữ trên màn hình, thông báo lỗi, chú thích, tên test. Ngoại lệ: đường dẫn trang (`/doan-truong/tham-dinh`) và mã `truong`, `doan-truong`, `lcd`.
- Kiểm tra dữ liệu vào ở biên (form, API, Excel). Không nuốt lỗi.
- Hàm dưới 50 dòng, file dưới 800 dòng. Không code chết, không làm trước việc chưa cần.
- Logic mới và lỗi đã sửa phải có test. Mỗi điều kiện chấm có ca đúng biên và ca vượt trần.
- Dự án dùng Prisma 8: lược đồ ở `src/prisma/contract.prisma`, không có `schema.prisma` hay `@prisma/client`. Sửa xong chạy `npm run contract:emit`.
- Giao diện: Tailwind + shadcn/ui + lucide. Chữ trên màn hình bằng tiếng Việt. Ưu tiên màn hình máy tính, không làm riêng cho điện thoại.

## Đọc gì cho việc gì

Chỉ đọc đúng mục cần; `docs/phan-tich-yeu-cau.md` dài, tìm tiêu đề rồi đọc mục đó.

| Việc | Đọc |
| --- | --- |
| `scoring` | phan-tich mục 2, 8.2, 8.3 |
| `criteria` | phan-tich mục 1, 8.1 |
| `submissions`, `review` | phan-tich mục 5, 6; màn tương ứng trong `docs/wireframe/` |
| `ranking`, `reports` | phan-tich mục 7, Q8–Q11, Q15 |
| `external-data` | phan-tich mục 3 |
| `auth` | quyet-dinh-da-chot |
| `infra` | dac-ta mục "Kế hoạch chạy thử trên máy Ubuntu" |

Không đọc `package-lock.json`, `src/prisma/contract.json`, `src/prisma/contract.d.ts`. Mỗi issue một phiên làm việc; không dùng subagent khi chưa được yêu cầu.

## Trước khi mở PR

Chạy `npm run lint`, `npm run typecheck`, `npm run build`. Commit và PR không ghi đồng tác giả, không ghi công cụ AI, không tag người.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
