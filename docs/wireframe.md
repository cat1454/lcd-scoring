# Wireframe hệ thống chấm điểm thi đua LCĐ

> Bản sao toàn văn trang wireframe trên Claude (bản cập nhật 25/12/2026, sau khi chốt nộp minh chứng bằng link Drive). Ảnh PNG của từng màn nằm trong thư mục [`wireframe/`](wireframe/).

13 màn hình chính cho cấp Đoàn trường, Trường ĐH Bách khoa – ĐHĐN. Màu xanh dương là phần Đoàn trường làm, xanh lá là phần Liên chi đoàn làm, theo luồng 5 bước trong [sơ đồ nghiệp vụ](so-do-nghiep-vu.md). Đoàn trường có thể trả lại hồ sơ kèm phản hồi để LCĐ bổ sung.

| # | Màn hình | Phía | Mô tả |
| --- | --- | --- | --- |
| 01 | [Đăng nhập](#01-đăng-nhập) | Chung | Một trang đăng nhập cho cả tài khoản Đoàn trường và tài khoản LCĐ. Bên trái nhắc lại 5 bước để người mới hiểu luồng. |
| 02 | [Tổng quan](#02-tổng-quan) | Đoàn trường | Thấy ngay đang ở bước nào, bao nhiêu LCĐ đã gửi, đã chấm, đang chờ bổ sung; bấm thẳng vào hồ sơ cần chấm. |
| 03 | [Tài khoản LCĐ](#03-tài-khoản-lcđ) | Đoàn trường | Đoàn trường cấp tài khoản, mỗi LCĐ đúng một tài khoản, kèm link thư mục Drive minh chứng của LCĐ đó. |
| 04 | [Chốt thang điểm](#04-chốt-thang-điểm) | Đoàn trường | Bước 1. Nhập file Bộ tiêu chí, kiểm tra con số tổng và mốc xếp loại, rồi chốt. |
| 05 | [Giao cán bộ thẩm định](#05-giao-cán-bộ-thẩm-định) | Đoàn trường | Bước 1. Giao mỗi tiêu chí cho một cán bộ; báo tiêu chí nào chưa có người chấm. |
| 06 | [Thẩm định, chấm điểm](#06-thẩm-định-chấm-điểm) | Đoàn trường | Bước 4. Xem và chấm trên một màn: file Drive xem trước bên trái, điểm, phản hồi và lịch sử bên phải; bấm Lưu là sang điều kiện kế, không phải mở tab mới. |
| 07 | [Công bố xếp loại](#07-công-bố-xếp-loại) | Đoàn trường | Bước 5. Bảng xếp hạng tự tính Tiên tiến, Xuất sắc theo mốc đã chốt; xuất Excel và công bố. |
| 08 | [Lịch sử theo năm](#08-lịch-sử-theo-năm) | Đoàn trường | Chọn năm học để xem lại xếp loại, điểm và bộ tiêu chí; xem một LCĐ qua các năm. |
| 09 | [Bộ tiêu chí](#09-bộ-tiêu-chí) | Liên chi đoàn | Bước 2. Danh sách điều kiện như một checklist: cái nào đã có minh chứng, cái nào còn thiếu. |
| 10 | [Kê khai hoạt động, nộp link minh chứng](#10-kê-khai-hoạt-động-nộp-link-minh-chứng) | Liên chi đoàn | Bước 2. Yêu cầu của điều kiện bên trái. Bên phải LCĐ mở thư mục Drive được chia sẻ, tải tệp lên rồi dán link vào điều kiện. |
| 11 | [Tự chấm và gửi](#11-tự-chấm-và-gửi) | Liên chi đoàn | Bước 3. Nhập điểm tự chấm, xem tổng, xác nhận BCH đã họp xét rồi gửi lên Đoàn trường. |
| 12 | [Phản hồi từ Đoàn trường](#12-phản-hồi-từ-đoàn-trường) | Liên chi đoàn | Khi hồ sơ bị trả lại: từng điều kiện cần sửa kèm lời phản hồi của cán bộ, lịch sử gửi, trả lại, bổ sung; bổ sung xong thì gửi lại. |
| 13 | [Xem kết quả](#13-xem-kết-quả) | Liên chi đoàn | Sau bước 5. Xếp loại, điểm chính thức cạnh điểm tự chấm theo từng tiêu chí. |

## Chung

### 01. Đăng nhập

Một trang đăng nhập cho cả tài khoản Đoàn trường và tài khoản LCĐ. Bên trái nhắc lại 5 bước để người mới hiểu luồng.

![01 Đăng nhập](wireframe/01-chung-01.png)

## Đoàn trường

### 02. Tổng quan

Thấy ngay đang ở bước nào, bao nhiêu LCĐ đã gửi, đã chấm, đang chờ bổ sung; bấm thẳng vào hồ sơ cần chấm.

![02 Tổng quan](wireframe/02-dt-01.png)

### 03. Tài khoản LCĐ

Đoàn trường cấp tài khoản, mỗi LCĐ đúng một tài khoản, kèm link thư mục Drive minh chứng của LCĐ đó.

![03 Tài khoản LCĐ](wireframe/03-dt-02.png)

### 04. Chốt thang điểm

Bước 1. Nhập file Bộ tiêu chí, kiểm tra con số tổng và mốc xếp loại, rồi chốt.

![04 Chốt thang điểm](wireframe/04-dt-03.png)

### 05. Giao cán bộ thẩm định

Bước 1. Giao mỗi tiêu chí cho một cán bộ; báo tiêu chí nào chưa có người chấm.

![05 Giao cán bộ thẩm định](wireframe/05-dt-04.png)

### 06. Thẩm định, chấm điểm

Bước 4. Xem và chấm trên một màn: file Drive xem trước bên trái, điểm, phản hồi và lịch sử bên phải; bấm Lưu là sang điều kiện kế, không phải mở tab mới.

![06 Thẩm định, chấm điểm](wireframe/06-dt-05.png)

### 07. Công bố xếp loại

Bước 5. Bảng xếp hạng tự tính Tiên tiến, Xuất sắc theo mốc đã chốt; xuất Excel và công bố.

![07 Công bố xếp loại](wireframe/07-dt-06.png)

### 08. Lịch sử theo năm

Chọn năm học để xem lại xếp loại, điểm và bộ tiêu chí; xem một LCĐ qua các năm.

![08 Lịch sử theo năm](wireframe/08-dt-07.png)

## Liên chi đoàn

### 09. Bộ tiêu chí

Bước 2. Danh sách điều kiện như một checklist: cái nào đã có minh chứng, cái nào còn thiếu.

![09 Bộ tiêu chí](wireframe/09-lcd-01.png)

### 10. Kê khai hoạt động, nộp link minh chứng

Bước 2. Yêu cầu của điều kiện bên trái. Bên phải LCĐ mở thư mục Drive được chia sẻ, tải tệp lên rồi dán link vào điều kiện.

![10 Kê khai hoạt động, nộp link minh chứng](wireframe/10-lcd-02.png)

### 11. Tự chấm và gửi

Bước 3. Nhập điểm tự chấm, xem tổng, xác nhận BCH đã họp xét rồi gửi lên Đoàn trường.

![11 Tự chấm và gửi](wireframe/11-lcd-03.png)

### 12. Phản hồi từ Đoàn trường

Khi hồ sơ bị trả lại: từng điều kiện cần sửa kèm lời phản hồi của cán bộ, lịch sử gửi, trả lại, bổ sung; bổ sung xong thì gửi lại.

![12 Phản hồi từ Đoàn trường](wireframe/12-lcd-04.png)

### 13. Xem kết quả

Sau bước 5. Xếp loại, điểm chính thức cạnh điểm tự chấm theo từng tiêu chí.

![13 Xem kết quả](wireframe/13-lcd-05.png)

## Giả định khi vẽ

- Tên LCĐ, tên cán bộ, điểm số và ngày tháng là dữ liệu mẫu. Tên tiêu chí, số điều kiện, điểm tối đa, thang chấm và mốc xếp loại lấy từ file Bộ tiêu chí 2026–2027 đã chốt.
- Phân công thẩm định theo tiêu chí: mỗi tiêu chí một cán bộ, chấm cho tất cả LCĐ.
- Đoàn trường trả lại hồ sơ theo từng điều kiện, kèm lời phản hồi; LCĐ chỉ sửa các điều kiện bị trả lại rồi gửi lại.
- LCĐ nhập điểm tự chấm theo từng điều kiện. Điều kiện mà file ghi “LCĐ không cần kê khai” hoặc “không yêu cầu đăng tải minh chứng” hiện nhãn Đoàn trường tự chấm.
- Minh chứng nộp bằng link Google Drive: Đoàn trường tạo thư mục cho từng LCĐ trên Drive của Đoàn trường và chia sẻ quyền tải lên; hệ thống chỉ lưu link, không lưu tệp. Vai trò của web app là truy vết: ai nộp link nào, lúc nào, ai chấm bao nhiêu, phản hồi gì, khi nào bổ sung.
- Việc BCH họp xét điểm tự chấm được xác nhận bằng một ô tick trước khi gửi.
- Vẽ cho màn hình máy tính; bản điện thoại chưa vẽ.
