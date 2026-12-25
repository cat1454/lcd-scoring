# Sơ đồ nghiệp vụ chấm điểm thi đua Liên chi đoàn

> Bản sao toàn văn trang sơ đồ trên Claude (bản ngày 25/12/2026). Hai hình PNG nằm trong thư mục [`so-do/`](so-do/).

Cấp Đoàn trường, Trường Đại học Bách khoa – Đại học Đà Nẵng. Liên chi đoàn gửi hồ sơ lên, Đoàn trường phản hồi khi cần, rồi chấm và công bố.

Màu: xanh dương là Đoàn trường làm, xanh lá là Liên chi đoàn làm.

![Sơ đồ 1: phân tầng vai trò](so-do/so-do-1-phan-tang-vai-tro.png)

![Sơ đồ 2: luồng chấm điểm](so-do/so-do-2-luong-cham-diem.png)

## Luồng 5 bước

| Bước | Việc | Người làm | Chi tiết |
| --- | --- | --- | --- |
| 1 | Chốt thang điểm | Đoàn trường | Cấp tài khoản cho từng LCĐ; nhập bộ tiêu chí từ Excel; giao cán bộ thẩm định |
| 2 | Tổng hợp minh chứng | Liên chi đoàn | Kê khai hoạt động; tải minh chứng |
| 3 | Tự chấm và gửi | BCH LCĐ | Họp xét điểm tự chấm; gửi lên Đoàn trường |
| 4 | Thẩm định, chấm điểm | Cán bộ thẩm định | Xem minh chứng cạnh điểm tự chấm; phản hồi nếu cần sửa; chấm điểm chính thức |
| 5 | Công bố xếp loại | Hội đồng thi đua | Chốt điểm, công bố; xuất Excel, lưu vào lịch sử năm |

Vòng phản hồi: ở bước 4 Đoàn trường phản hồi, LCĐ sửa ở bước 3 rồi gửi lại.

```mermaid
flowchart LR
  S1[1. Chốt thang điểm<br/>Đoàn trường] --> S2[2. Tổng hợp minh chứng<br/>Liên chi đoàn]
  S2 --> S3[3. Tự chấm và gửi<br/>BCH LCĐ]
  S3 --> S4[4. Thẩm định, chấm điểm<br/>Cán bộ thẩm định]
  S4 -->|phản hồi, cần sửa| S3
  S4 --> S5[5. Công bố xếp loại<br/>Hội đồng thi đua]
```

## Ai làm gì

### Đoàn trường

- **Quản trị, Hội đồng thi đua:** cấp tài khoản, mỗi LCĐ một tài khoản. Chốt thang điểm, phân công cán bộ thẩm định, chốt điểm và công bố xếp loại.
- **Cán bộ thẩm định:** xem hồ sơ LCĐ gửi lên ở phần được phân công, phản hồi khi hồ sơ cần sửa, rồi chấm điểm chính thức.

### Liên chi đoàn

- **Tài khoản LCĐ, do Đoàn trường cấp:** mỗi LCĐ một tài khoản, BCH LCĐ sử dụng. Tổng hợp minh chứng, tự chấm, họp xét rồi gửi lên Đoàn trường; sửa theo phản hồi rồi gửi lại.

## Công cụ cho Đoàn trường

- **Xuất, nhập Excel:** nhập bộ tiêu chí từ Excel khi chốt thang điểm. Xuất bảng tổng hợp điểm theo mẫu Excel hiện tại.
- **Lịch sử theo năm:** giữ bộ tiêu chí, điểm và xếp loại của từng LCĐ qua từng năm học; chọn năm để xem lại.

## Quy tắc điểm

| Con số | Ý nghĩa |
| --- | --- |
| 180 | điểm tiêu chí, gồm 43 điều kiện |
| 168 | điểm thưởng tối đa |
| ≥ 80 | điểm để đạt Tiên tiến |
| ≤ 20% | số đơn vị Tiên tiến được xét Xuất sắc |

Mọi lần đổi điểm đều lưu lại ai đổi, lúc nào và lý do.

*Theo đặc tả yêu cầu và file Bộ tiêu chí; xuất nhập Excel, lịch sử theo năm và luồng phản hồi là yêu cầu thêm của nhóm.*
