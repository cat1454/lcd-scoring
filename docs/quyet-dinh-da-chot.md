# Các quyết định đã chốt (25/12/2026)

Danh sách này gom các quyết định nhóm đã chốt cho hệ thống chấm điểm thi đua LCĐ. Chi tiết và lý do nằm trong [đặc tả chọn công nghệ](dac-ta-cong-nghe.md); các quyết định nghiệp vụ tạm (Q, C, L) nằm ở mục 8 của [tài liệu phân tích yêu cầu](phan-tich-yeu-cau.md) và vẫn chờ Đoàn trường xác nhận.

| Hạng mục | Đã chốt |
| --- | --- |
| Khung ứng dụng | Next.js (TypeScript), giao diện và API chung một dự án |
| Giao diện | Tailwind CSS + shadcn/ui, biểu tượng lucide |
| Cơ sở dữ liệu | PostgreSQL, truy cập qua Prisma |
| Minh chứng | Nộp bằng link Google Drive: Đoàn trường tạo thư mục Drive và chia sẻ quyền cho từng LCĐ tải lên; LCĐ dán link file hoặc thư mục theo từng điều kiện. File nằm trên Drive của Đoàn trường ngay từ đầu, Đoàn trường giữ quyền thư mục và chia sẻ; máy chủ không chứa file |
| Màn chấm điểm | Xem và chấm trên một màn: bên trái nhúng bản xem trước của file Drive, bên phải là ô chấm điểm và phản hồi, có nút qua điều kiện kế tiếp. Bản xem trước chỉ hiện khi cán bộ đăng nhập tài khoản Google có quyền xem thư mục |
| Vai trò của ứng dụng | Truy vết: LCĐ nào nộp link nào cho điều kiện nào và lúc nào, điểm tự chấm và điểm chấm, phản hồi của cán bộ, các lần nộp lại, nhật ký mọi thay đổi (ai, lúc nào, giá trị cũ, mới) |
| Excel | ExcelJS: nhập bộ tiêu chí, xuất bảng điểm theo mẫu |
| Đăng nhập | Tên đăng nhập và mật khẩu do Đoàn trường cấp, mỗi LCĐ một tài khoản; không tự đăng ký, không đăng nhập Google; Đoàn trường đặt lại mật khẩu |
| Phân quyền | 2 cấp: Đoàn trường và LCĐ; mỗi tài khoản LCĐ chỉ thấy hồ sơ của LCĐ mình |
| Luồng hồ sơ | LCĐ nộp → Đoàn trường chấm và ghi phản hồi → LCĐ bổ sung, nộp lại → Đoàn trường duyệt, khóa |
| Lịch sử | Lưu bộ tiêu chí, điểm và xếp loại theo từng năm học |
| Nơi chạy giai đoạn đầu | Máy Ubuntu có IP công khai của dự án UD_NEXUS, bằng Docker Compose gồm ứng dụng và PostgreSQL, tách thư mục, cổng và CSDL riêng |
| Tên miền | Tên miền phụ do trường cấp |
| Tài khoản dịch vụ | Tạo bằng email chung của Đoàn trường |
| Ưu tiên trước mắt | Chạy được và chấm được |

Còn mở: LCĐ có quyền tải lên thì vẫn sửa hoặc xóa được file sau khi gửi; nên chốt cách giữ minh chứng cố định sau hạn nộp (ví dụ Đoàn trường thu quyền sửa). Từ đặc tả: trường có cấp máy chủ cho giai đoạn chính thức không; mỗi năm minh chứng bao nhiêu GB và giữ bao nhiêu năm; có quy định dữ liệu phải đặt tại Việt Nam hay cần hóa đơn không.
