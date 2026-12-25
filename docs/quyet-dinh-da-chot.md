# Các quyết định đã chốt (25/12/2026)

Danh sách này gom các quyết định nhóm đã chốt cho hệ thống chấm điểm thi đua LCĐ. Chi tiết và lý do nằm trong [đặc tả chọn công nghệ](dac-ta-cong-nghe.md); các quyết định nghiệp vụ tạm (Q, C, L) nằm ở mục 8 của [tài liệu phân tích yêu cầu](phan-tich-yeu-cau.md) và vẫn chờ Đoàn trường xác nhận.

| Hạng mục | Đã chốt |
| --- | --- |
| Khung ứng dụng | Next.js (TypeScript), giao diện và API chung một dự án |
| Giao diện | Tailwind CSS + shadcn/ui, biểu tượng lucide |
| Cơ sở dữ liệu | PostgreSQL, truy cập qua Prisma |
| Lưu minh chứng | Kho chuẩn S3: MinIO khi tự chạy trên máy Ubuntu (Cloudflare R2 nếu chuyển lên cloud) |
| Excel | ExcelJS: nhập bộ tiêu chí, xuất bảng điểm theo mẫu |
| Đăng nhập | Tên đăng nhập và mật khẩu do Đoàn trường cấp, mỗi LCĐ một tài khoản; không tự đăng ký, không đăng nhập Google; Đoàn trường đặt lại mật khẩu |
| Phân quyền | 2 cấp: Đoàn trường và LCĐ; mỗi tài khoản LCĐ chỉ thấy hồ sơ của LCĐ mình |
| Luồng hồ sơ | LCĐ nộp → Đoàn trường chấm và ghi phản hồi → LCĐ bổ sung, nộp lại → Đoàn trường duyệt, khóa |
| Lịch sử | Lưu bộ tiêu chí, điểm và xếp loại theo từng năm học |
| Nơi chạy giai đoạn đầu | Máy Ubuntu có IP công khai của dự án UD_NEXUS, bằng Docker Compose, tách thư mục, cổng và CSDL riêng |
| Tên miền | Tên miền phụ do trường cấp |
| Tài khoản dịch vụ | Tạo bằng email chung của Đoàn trường |
| Ưu tiên trước mắt | Chạy được và chấm được |

Câu còn mở (từ đặc tả): trường có cấp máy chủ cho giai đoạn chính thức không; mỗi năm minh chứng bao nhiêu GB và giữ bao nhiêu năm; có quy định dữ liệu phải đặt tại Việt Nam hay cần hóa đơn không.
