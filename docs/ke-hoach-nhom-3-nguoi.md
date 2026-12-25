# Kế hoạch xây dựng hệ thống chấm điểm LCĐ (nhóm 3 người)

> Bản sao toàn văn từ tài liệu gốc trên Claude, lấy ngày 25/12/2026. Khi bản gốc thay đổi, cập nhật lại file này.

> **Một số điểm đã được thay thế**, xem mục "Điểm thay thế tài liệu cũ" trong [các quyết định đã chốt](quyet-dinh-da-chot.md).

25 thg 12, 2026 · @pipi

## Tóm tắt và giả định

Nhóm 3 người làm 12 tuần thực tế, từ 04/01/2027 đến 11/04/2027 (nghỉ Tết 2 tuần), chia theo module trọn gói cả backend lẫn giao diện. Có 3 mốc: cấu hình xong bộ tiêu chí trên hệ thống (31/01), bản thí điểm cho vài LCĐ kê khai và nộp minh chứng (14/03), bàn giao và mở cho toàn bộ LCĐ (11/04). Lý do cần bản thí điểm sớm: kỳ 2026–2027 đã chạy từ 01/9/2026, LCĐ cần chỗ nộp minh chứng càng sớm càng tốt, còn phần xếp loại chỉ cần trước hạn chốt hồ sơ 07/8/2027.

Các giả định dưới đây do Claude tự chọn vì chưa có thông tin. Đổi giả định nào thì lịch và phân vai đổi theo.

| # | Giả định | Ảnh hưởng nếu sai |
| --- | --- | --- |
| G1 | Cả 3 thành viên đều code được web full-stack ở mức sinh viên năm 3–4; một người mạnh backend, một người mạnh giao diện | Phân vai ở mục Phân vai phải đổi |
| G2 | Mỗi người dành khoảng 20 giờ/tuần (vừa học vừa làm) | Làm toàn thời gian thì rút còn khoảng 7–8 tuần |
| G3 | Công nghệ: Next.js (TypeScript) + PostgreSQL (Prisma), lưu minh chứng trên kho chuẩn S3 (MinIO hoặc Cloudflare R2), tài khoản LCĐ do Đoàn trường cấp; chạy Docker, tạm thời trên máy Ubuntu của nhóm (dự án UD\_NEXUS), chính thức theo bản đặc tả chọn công nghệ và chi phí | Đổi sang công nghệ nhóm đã quen (ví dụ Spring Boot, Laravel) không đổi lịch nếu cả nhóm cùng quen |
| G4 | Bắt đầu 04/01/2027; nghỉ Tết từ 01/02 đến 14/02/2027 | Lịch dời theo |
| G5 | Khoảng 15 LCĐ và 5–10 cán bộ thẩm định dùng hệ thống | Hơn 50 đơn vị thì cần thêm thời gian kiểm thử tải |
| G6 | Các quyết định tạm ở mục 8 của tài liệu phân tích được giữ, mọi quyết định là tham số cấu hình | Đoàn trường đổi quy tắc chỉ cần sửa cấu hình, không đổi lịch |
| G7 | Phần mềm Quản lý đoàn viên và BK UNION HUB chưa có API; bản đầu nhận số liệu bằng file Excel xuất ra | Nếu có API thì thêm khoảng 1 tuần để nối trực tiếp |

Nhóm nên hỏi Đoàn trường G6 và G7 ngay trong tuần đầu, vì đây là hai điểm nhóm không tự quyết được.

## Các module của hệ thống

Hệ thống chia thành 12 module, tổng khoảng 36 tuần công (3 người × 12 tuần). Mỗi module có một người phụ trách trọn gói và một người dự phòng, người dự phòng là người review code của module đó.

| # | Module | Nội dung chính | Cần có trước | Phụ trách | Dự phòng | Tuần công |
| --- | --- | --- | --- | --- | --- | --- |
| M01 | Nền tảng | Repo, CI, môi trường staging, mô hình dữ liệu, đăng nhập cơ bản (TV1); khung giao diện chung (TV3) | Không | TV1, TV3 | TV2 | 4 |
| M02 | Phân quyền đầy đủ | 4 vai trò: Quản trị Đoàn trường, Cán bộ thẩm định (theo mảng hoặc LCĐ được giao), Tài khoản LCĐ, Người nhập số liệu ngoài | M01 | TV1 | TV3 | 2 |
| M03 | Nhật ký thay đổi | Ghi người làm, thời điểm, giá trị cũ, mới, lý do; chỉ thêm, không sửa xóa | M01 | TV1 | TV2 | 1 |
| M04 | Kỳ đánh giá và bộ tiêu chí | Tạo kỳ và trạng thái kỳ; cây Tiêu chí → Nội dung → Điều kiện có phiên bản; nhập bộ tiêu chí từ file Excel; chốt số đoàn viên (Q14) | M01 | TV1 | TV2 | 3 |
| M05 | Bộ máy tính điểm | 10 kiểu chấm K1–K10 và kiểu nhập điểm trực tiếp; kiểm tra bảng bậc hở hoặc chồng; bộ test cho đủ 43 điều kiện và 14 mục thưởng | M04 | TV2 | TV1 | 4 |
| M06 | Đăng ký kế hoạch | Nháp → Chờ duyệt → Đã duyệt hoặc Trả lại; kế hoạch đã duyệt tự gắn làm minh chứng (Q5) | M01, M04 | TV3 | TV2 | 2 |
| M07 | Kê khai và minh chứng | Hoạt động gắn nhiều điều kiện, cảnh báo tính trùng (Q13); tải và xem PDF, ảnh trên trình duyệt; tự chấm; nộp, rút, bổ sung | M04, M05, M06 | TV3 | TV1 | 4 |
| M08 | Thẩm định, thưởng và trừ | Màn hình minh chứng cạnh điểm tự chấm; danh sách kiểm (logo, tần suất, khung ngày); trả bổ sung; chấm tạm; nhập thưởng, trừ (Q6, Q7) | M05, M07 | TV2 | TV3 | 4 |
| M09 | Nhập số liệu ngoài | Nhập Excel từ Phần mềm QLĐV, BK UNION HUB, sổ điều động, sheet phân công đăng bài (nguồn N2–N5) | M04, M05 | TV2 | TV1 | 1 |
| M10 | Tổng hợp, xếp loại, xếp hạng | Tổng điểm, Tiên tiến từ 80, Xuất sắc 20% làm tròn xuống, xét đồng điểm (Q8–Q11); bảng xếp hạng tạm và chính thức, quyền xem theo Q15 | M05, M08 | TV1 | TV2 | 2 |
| M11 | Phúc khảo và thông báo | Giải trình 5 ngày làm việc, trả lời 5 ngày làm việc, một lần mỗi điều kiện (Q12); thông báo trong hệ thống và email khi đổi trạng thái, sắp hạn | M08 | TV3 | TV2 | 2 |
| M12 | Xuất báo cáo | Bảng tổng hợp theo mẫu Excel hiện tại thêm cột điểm thẩm định và lý do; biên bản thẩm định PDF; danh sách xếp loại (xuất được khi M10 xong) | M08, M10 | TV2 | TV3 | 1 |

Cộng thêm 2 tuần công kiểm thử, tài liệu và bàn giao cho mỗi người ở sprint cuối, tổng 6 tuần công.

## Phân vai 3 thành viên

Mỗi người gánh 12 tuần công, chia theo ba phía của nghiệp vụ: phía cấu hình và kết quả của Đoàn trường, phía chấm điểm, và phía LCĐ. Cách chia này giúp mỗi người đứng tên một luồng nghiệp vụ trọn vẹn, ít phải chờ nhau.

| Thành viên | Vai trò | Module phụ trách | Việc chung | Tuần công |
| --- | --- | --- | --- | --- |
| TV1 | Trưởng nhóm, kiến trúc, phía Đoàn trường | M01 (nền tảng), M02, M03, M04, M10 | Thiết kế CSDL, triển khai máy chủ, làm đầu mối với Đoàn trường, chủ trì họp sprint | 12 |
| TV2 | Nghiệp vụ chấm điểm | M05, M08, M09, M12 | Giữ bộ test tính điểm; đối chiếu từng điều kiện với file Bộ tiêu chí | 12 |
| TV3 | Phía LCĐ, giao diện, kiểm thử | M01 (khung giao diện), M06, M07, M11 | Thiết kế giao diện chung; viết kịch bản kiểm thử và UAT; hướng dẫn sử dụng | 12 |

Quy tắc làm việc chung:

- Sprint 2 tuần, họp lập kế hoạch đầu sprint, demo cuối sprint; trao đổi nhanh 15 phút vào thứ Hai, thứ Năm.
- Mọi thay đổi vào nhánh chính qua pull request, người dự phòng của module duyệt.
- TV1 và TV2 cùng chốt định dạng tham số của 10 kiểu chấm ngay sprint 1, vì M04, M05, M07 đều phụ thuộc vào nó.
- TV3 làm giao diện trên dữ liệu giả (API giả lập) khi API thật chưa xong, để không bị chờ.

## Lộ trình 12 tuần và các mốc

Bộ tiêu chí và bộ máy tính điểm phải xong trước Tết, vì sau Tết cả kê khai (TV3) và thẩm định (TV2) đều chạy trên chúng. Phúc khảo và xếp loại làm sau cùng, vì chỉ làm được khi đã có điểm chấm tạm.

*Biểu đồ "Lịch 3 thành viên · 6 sprint, 3 mốc" (mỗi người một luồng việc liên tục, thí điểm trước bàn giao 4 tuần) chỉ có trong bản gốc; các mốc ghi đủ ở danh sách dưới đây.*

Mỗi người làm một module tại một thời điểm, không ai ngồi chờ người khác. Đường nét đứt là ngày bản thí điểm mở cho LCĐ.

1. **Khởi động (04–10/01):** xin Đoàn trường duyệt mục 8 và hỏi cách lấy dữ liệu Phần mềm QLĐV, BK UNION HUB; chốt mô hình dữ liệu, định dạng tham số 10 kiểu chấm, wireframe; dựng repo, CI, staging.
2. **Sprint 1 (11–24/01):** nền tảng và đăng nhập cơ bản; bộ máy tính điểm với K1, K2, K4; khung giao diện; bắt đầu cấu hình bộ tiêu chí.
3. **Sprint 2 (25–31/01), Mốc 1:** nhập bộ tiêu chí từ file Excel, hệ thống tự cộng ra 43 điều kiện, 180 điểm; đủ 10 kiểu chấm có test; đăng ký kế hoạch chạy được.
4. **Nghỉ Tết (01–14/02).**
5. **Sprint 3 (15–28/02):** kê khai và minh chứng; thẩm định, trả bổ sung; phân quyền theo 4 vai trò.
6. **Sprint 4 (01–14/03), Mốc 2:** thưởng, trừ, chấm tạm, nhật ký thay đổi; mở bản thí điểm cho 2–3 LCĐ đăng ký kế hoạch, kê khai, nộp minh chứng và cho cán bộ chấm thử.
7. **Sprint 5 (15–28/03):** tổng hợp, xếp loại, xếp hạng; phúc khảo, thông báo; nhập số liệu ngoài; xuất báo cáo; sửa lỗi từ thí điểm.
8. **Sprint 6 (29/03–11/04), Mốc 3:** UAT, đối chiếu điểm, kiểm thử tải và phân quyền, tài liệu, tập huấn; mở cho toàn bộ LCĐ.

## Kiểm thử, rủi ro và bàn giao

Bộ máy tính điểm là phần dễ sai nhất và tốn công sửa nhất, nên nó có bộ test riêng chạy mỗi lần đẩy code, viết từ chính các ví dụ trong file Bộ tiêu chí.

### Kiểm thử

| Loại | Phạm vi | Ai làm | Khi nào |
| --- | --- | --- | --- |
| Test đơn vị tính điểm | Mỗi điều kiện trong 43 điều kiện và 14 mục thưởng có ít nhất một ca đúng biên và một ca vượt trần | TV2 | Từ sprint 1, chạy trong CI |
| Test luồng trạng thái | Chưa nộp → Đã nộp → Cần bổ sung → Đã chấm tạm → Đang giải trình → Đã duyệt → Đã khóa; kế hoạch; trạng thái kỳ | TV1, TV3 | Từ sprint 3 |
| Test phân quyền | LCĐ không xem được hồ sơ đơn vị khác; cán bộ chỉ thấy mảng được giao; bảng xếp hạng khóa đến khi chốt kỳ | TV1 | Sprint 4 và 6 |
| Test giao diện đầu cuối | 5 luồng chính: duyệt kế hoạch, kê khai và nộp, thẩm định, phúc khảo, chốt và xuất báo cáo | TV3 | Sprint 5 và 6 |
| Đối chiếu kết quả | Chấm lại hồ sơ một LCĐ năm trước trên hệ thống, so với điểm chấm tay | Cả nhóm cùng Đoàn trường | Sprint 6 |
| Thí điểm | 2–3 LCĐ dùng thật từ 15/03, ghi lỗi và góp ý | TV3 đầu mối | Sprint 5 |
| UAT | Đoàn trường chạy kịch bản nghiệm thu theo từng vai trò | TV3 soạn kịch bản, cả nhóm hỗ trợ | Sprint 6 |
| Tải và an toàn | Khoảng 15 LCĐ nộp cùng lúc sát hạn; giới hạn loại và dung lượng file; sao lưu hằng ngày | TV1 | Sprint 6 |

### Rủi ro

| Rủi ro | Cách giảm |
| --- | --- |
| Đoàn trường đổi quy tắc chấm giữa chừng | Mọi quyết định ở mục 8 là cấu hình; xin Đoàn trường duyệt mục 8 trong tuần đầu |
| Phần mềm QLĐV, BK UNION HUB không cho lấy dữ liệu | Nhập bằng file Excel xuất ra; có ô nhập điểm tay cho người nhập số liệu ngoài |
| LCĐ có nhiều minh chứng từ 09/2026 cần nhập bù | Cho tải nhiều file một lần; kế hoạch đã duyệt trước khi có hệ thống thì tải kèm văn bản duyệt |
| Một thành viên bận thi hoặc ốm | Người dự phòng đã review code module đó; sprint 6 để trống khoảng 20% làm đệm |
| Sau Tết khó lấy lại nhịp | Sprint trước Tết chỉ 1 tuần và kết thúc bằng mốc rõ ràng; sau Tết bắt đầu bằng demo lại |

### Bàn giao

- [ ] Mã nguồn trên kho của Đoàn trường, kèm hướng dẫn cài đặt và cấu hình bằng Docker
- [ ] Tài liệu thiết kế: mô hình dữ liệu, danh sách API, định dạng tham số 10 kiểu chấm
- [ ] Hướng dẫn sử dụng cho 3 nhóm người dùng: LCĐ, cán bộ thẩm định, quản trị
- [ ] Một buổi tập huấn cho cán bộ Đoàn trường và đại diện các LCĐ
- [ ] Bộ tiêu chí 2026–2027 đã cấu hình sẵn và tài khoản cho các LCĐ
- [ ] Hỗ trợ sửa lỗi 1 tháng sau bàn giao, đến 11/05/2027
