# Hệ thống chấm điểm thi đua Liên chi đoàn

Ứng dụng web để Đoàn trường Trường ĐH Bách khoa – ĐHĐN chấm điểm thi đua các Liên chi đoàn (LCĐ): LCĐ kê khai và nộp minh chứng, tự chấm và gửi; Đoàn trường thẩm định, phản hồi, chấm điểm, công bố xếp loại.

Repo hiện có khung dự án Next.js chạy được, bộ Docker Compose chạy thử và toàn bộ tài liệu. Các chức năng nghiệp vụ chưa được viết.

## Các quyết định đã chốt (25/12/2026)

- **Công nghệ:** Next.js (TypeScript) + Tailwind CSS + shadcn/ui; PostgreSQL qua Prisma; ExcelJS cho Excel.
- **Minh chứng bằng link Google Drive:** Đoàn trường tạo thư mục Drive và chia sẻ quyền cho từng LCĐ tải minh chứng lên; LCĐ dán link file hoặc thư mục theo từng điều kiện. File nằm trên Drive của Đoàn trường ngay từ đầu, Đoàn trường giữ quyền thư mục và chia sẻ; máy chủ không chứa file. Sau hạn nộp, Đoàn trường thu quyền sửa của LCĐ để minh chứng giữ cố định. Hàm kiểm tra link ở `src/lib/minh-chung.ts`.
- **Màn chấm điểm:** xem và chấm trên một màn, bên trái nhúng bản xem trước của file Drive, bên phải là ô chấm điểm và phản hồi, có nút qua điều kiện kế tiếp. Cán bộ chấm cần đăng nhập tài khoản Google có quyền xem thư mục thì bản xem trước mới hiện.
- **Ứng dụng để truy vết:** ghi lại LCĐ nào nộp link nào cho điều kiện nào và lúc nào, điểm tự chấm và điểm chấm, phản hồi của cán bộ, các lần nộp lại, kèm nhật ký mọi thay đổi.
- **Tài khoản:** Đoàn trường cấp, mỗi LCĐ một tài khoản, đăng nhập bằng tên đăng nhập và mật khẩu; Đoàn trường đặt lại mật khẩu khi cần.
- **Luồng hồ sơ:** Đoàn trường ghi phản hồi, LCĐ sửa và nộp lại; mọi lần nộp được lưu.
- **Excel và lịch sử:** nhập bộ tiêu chí từ Excel, xuất bảng điểm ra Excel, lưu bộ tiêu chí, điểm và xếp loại theo từng năm học.
- **Nơi chạy giai đoạn đầu:** máy Ubuntu có IP công khai của dự án UD_NEXUS, chạy bằng Docker Compose (ứng dụng và PostgreSQL), trên tên miền phụ do trường cấp.
- **Tài khoản dịch vụ:** tạo bằng email chung của Đoàn trường.
- **Ưu tiên trước mắt:** chạy được và chấm được.

Bảng đầy đủ: [docs/quyet-dinh-da-chot.md](docs/quyet-dinh-da-chot.md).

## Tài liệu

| Tài liệu | Nội dung |
| --- | --- |
| [Các quyết định đã chốt](docs/quyet-dinh-da-chot.md) | Bảng gọn các quyết định |
| [Phân tích yêu cầu](docs/phan-tich-yeu-cau.md) | Toàn văn, gồm mục 8 quyết định tạm |
| [Đặc tả chọn công nghệ và chi phí](docs/dac-ta-cong-nghe.md) | Toàn văn, gồm kế hoạch chạy thử trên máy Ubuntu |
| [Kế hoạch nhóm 3 người](docs/ke-hoach-nhom-3-nguoi.md) | Module, phân vai, lộ trình 12 tuần |
| [Sơ đồ nghiệp vụ](docs/so-do-nghiep-vu.md) | Luồng 5 bước và 2 ảnh sơ đồ |
| [Wireframe](docs/wireframe.md) | 13 màn hình kèm ảnh |
| [Bộ tiêu chí 2026–2027 (Excel)](docs/bo-tieu-chi/) | [Bản đã chốt](docs/bo-tieu-chi/Bo_tieu_chi_LCD_2026-2027_ban_da_chot.xlsx) và [bản ghi thay đổi](docs/bo-tieu-chi/Bo_tieu_chi_LCD_2026-2027_ban_ghi_thay_doi.xlsx) |
| [Logo các đơn vị](docs/logo-don-vi.md) | Link logo trường, Đoàn trường, 9 LCĐ; dữ liệu cho ứng dụng ở `src/config/units.ts` |

## Đóng góp

Đọc [CONTRIBUTING.md](CONTRIBUTING.md) (issue, nhánh, PR) và [AGENTS.md](AGENTS.md) (luật kỹ thuật, chia module) trước khi code.

## Chạy trên máy cá nhân

Cần Node.js 22 trở lên và Docker (để chạy PostgreSQL).

```bash
git clone https://github.com/cat1454/lcd-scoring.git
cd lcd-scoring
npm install
cp .env.example .env        # rồi sửa mật khẩu và điền AUTH_SECRET trong .env
docker compose up -d db     # PostgreSQL ở 127.0.0.1:5433
npx prisma db migrate       # tạo bảng trên CSDL trống
npm run account:doan-truong -- doantruong   # tạo tài khoản Đoàn trường, in mật khẩu một lần
npm run dev                 # mở http://localhost:3000
```

Các lệnh khác:

| Lệnh | Việc |
| --- | --- |
| `npm run build` | Build bản production |
| `npm run lint` | Kiểm tra mã |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Test mã; test cần CSDL tự bỏ qua khi chưa có `TEST_DATABASE_URL` |
| `npm run test:pr-rules` | Test bộ luật kiểm tra PR |
| `npm run account:doan-truong -- <tên đăng nhập>` | Tạo tài khoản Đoàn trường duy nhất với mật khẩu ngẫu nhiên, chỉ in một lần |
| `npm run contract:emit` | Sinh lại kiểu dữ liệu Prisma sau khi sửa `src/prisma/contract.prisma` |
| `npx shadcn@latest add <tên>` | Thêm thành phần shadcn/ui (cấu hình ở `components.json`) |

## Cơ sở dữ liệu

Lược đồ ở [`src/prisma/contract.prisma`](src/prisma/contract.prisma), các bước tạo và đổi bảng ở `migrations/`.

- **Tạo bảng trên CSDL trống, hoặc cập nhật sau khi kéo mã mới:** `npx prisma db migrate`. Lệnh đọc `DATABASE_URL` trong `.env`. Không dùng `prisma db init` hay `prisma db update`: hai lệnh này bỏ qua `migrations/` nên thiếu phần chặn sửa, xóa nhật ký.
- **Kiểm tra bảng có khớp lược đồ:** `npx prisma db verify --strict`.
- **Khi sửa lược đồ:**
  1. Sửa `contract.prisma`, chạy `npm run contract:emit`.
  2. Chạy `npx prisma migration plan --name <ten-ngan>`, đọc lại `migration.ts` vừa sinh.
  3. Chạy `npx prisma db migrate`, rồi commit cả `src/prisma/` và `migrations/`. Không sửa migration đã vào `develop`.
- **Test với CSDL thật:** đặt `TEST_DATABASE_URL` trong `.env` rồi chạy `npm test`. Test tự tạo một CSDL tạm trên máy chủ đó và tự xóa khi xong, nên tài khoản cần quyền tạo CSDL (tài khoản `lcd` của Docker Compose có sẵn).

## Chạy thử trên máy Ubuntu (UD_NEXUS)

Làm theo 5 bước trong mục "Kế hoạch chạy thử trên máy Ubuntu" của [đặc tả](docs/dac-ta-cong-nghe.md): kiểm tra máy, tạo `/opt/lcd-scoring` với file `.env` riêng, chạy [`docker-compose.yml`](docker-compose.yml), mở ra ngoài qua Nginx + certbot trên tên miền phụ của trường, rồi thử sao lưu và khôi phục bằng `pg_dump`.

Bộ Compose hiện chạy PostgreSQL 16 và một trang thử (`traefik/whoami`) ở cổng 127.0.0.1:3100. Khi ứng dụng có chức năng, thay dịch vụ `web` bằng image build từ [`Dockerfile`](Dockerfile) theo phần ghi chú trong `docker-compose.yml`. Trước đó điền `AUTH_SECRET` trong `.env`, chạy `npx prisma db migrate` rồi `npm run account:doan-truong -- <tên đăng nhập>` từ thư mục mã nguồn trên máy chủ.

## Cấu trúc thư mục

```
src/app/            Trang và API (App Router)
src/components/ui/  Thành phần giao diện kiểu shadcn/ui
src/modules/        Nghiệp vụ, mỗi module một thư mục (xem AGENTS.md)
src/lib/            Hàm dùng chung
src/config/         Danh sách đơn vị và link logo
src/prisma/         Lược đồ CSDL (contract.prisma) và kết nối
migrations/         Các bước tạo, đổi bảng do Prisma sinh ra
docs/               Tài liệu, sơ đồ, wireframe, bộ tiêu chí
docker-compose.yml  Bộ chạy thử PostgreSQL + trang thử
Dockerfile          Image một dịch vụ cho ứng dụng
```
