# Các quyết định đã chốt (cập nhật 02/01/2027)

Danh sách này gom các quyết định nhóm đã chốt cho hệ thống chấm điểm thi đua LCĐ. Chi tiết và lý do nằm trong [đặc tả chọn công nghệ](dac-ta-cong-nghe.md); các quyết định nghiệp vụ tạm (Q, C, L) nằm ở mục 8 của [tài liệu phân tích yêu cầu](phan-tich-yeu-cau.md). Mục nào đã ghi trong tài liệu này thì theo tài liệu này; mục còn lại vẫn là tạm.

| Hạng mục | Đã chốt |
| --- | --- |
| Khung ứng dụng | Next.js (TypeScript), giao diện và API chung một dự án |
| Giao diện | Tailwind CSS + shadcn/ui, biểu tượng lucide |
| Thiết bị | Ưu tiên màn hình máy tính; không làm và không kiểm tra riêng cho điện thoại (chốt 29/12/2026) |
| Cơ sở dữ liệu | PostgreSQL, truy cập qua Prisma |
| Minh chứng | Nộp bằng link Google Drive: Đoàn trường tạo thư mục Drive và chia sẻ quyền cho từng LCĐ tải lên; LCĐ dán link file hoặc thư mục theo từng điều kiện. File nằm trên Drive của Đoàn trường ngay từ đầu, Đoàn trường giữ quyền thư mục và chia sẻ; máy chủ không chứa file |
| Giữ minh chứng cố định | Sau hạn nộp, Đoàn trường thu quyền sửa của LCĐ trên thư mục Drive, để file không bị sửa hoặc xóa sau khi chấm |
| Màn chấm điểm | Xem và chấm trên một màn: bên trái nhúng bản xem trước của file Drive, bên phải là ô chấm điểm và phản hồi, có nút qua điều kiện kế tiếp. Bản xem trước chỉ hiện khi cán bộ đăng nhập tài khoản Google có quyền xem thư mục |
| Vai trò của ứng dụng | Truy vết: LCĐ nào nộp link nào cho điều kiện nào và lúc nào, điểm tự chấm và điểm chấm, phản hồi của cán bộ, các lần nộp lại, nhật ký mọi thay đổi (ai, lúc nào, giá trị cũ, mới) |
| Excel | ExcelJS: nhập bộ tiêu chí, xuất bảng điểm theo mẫu |
| Đăng nhập | Tên đăng nhập và mật khẩu do Đoàn trường cấp, mỗi LCĐ một tài khoản; không tự đăng ký, không đăng nhập Google; Đoàn trường đặt lại mật khẩu |
| Tài khoản Đoàn trường | Chỉ một tài khoản, cả Đoàn trường dùng chung; tài khoản này chốt điểm và công bố |
| Phân quyền | 2 cấp: Đoàn trường và LCĐ; mỗi tài khoản LCĐ chỉ thấy hồ sơ của LCĐ mình |
| Giao cán bộ thẩm định | Bỏ khỏi bản đầu, vì cả Đoàn trường dùng chung một tài khoản |
| Đăng ký kế hoạch | Lùi, không làm trong bản đầu; LCĐ dán link kế hoạch đã được Đoàn trường phê duyệt như các minh chứng khác |
| Phúc khảo | Lùi, không làm trong bản đầu |
| Luồng hồ sơ | LCĐ nộp → Đoàn trường chấm và ghi phản hồi → LCĐ bổ sung, nộp lại → Đoàn trường duyệt, khóa |
| Lịch sử | Lưu bộ tiêu chí, điểm và xếp loại theo từng năm học |
| Nơi chạy giai đoạn đầu | Máy Ubuntu có IP công khai của dự án UD_NEXUS, bằng Docker Compose gồm ứng dụng và PostgreSQL, tách thư mục, cổng và CSDL riêng |
| Tên miền | Tên miền phụ do trường cấp. Bản chạy thử tạm dùng `lcd.danangtoiiu.live` qua Cloudflare Tunnel (30/12/2026) |
| Tài khoản dịch vụ | Tạo bằng email chung của Đoàn trường |
| Ưu tiên trước mắt | Chạy được và chấm được |

## Quy tắc chấm đã chốt

Lấy nguyên từ mục 7 và mục 8 của [phân tích yêu cầu](phan-tich-yeu-cau.md), không thêm quy tắc mới. Đoàn trường đã đồng ý dòng 1, 2, 4, 5; dòng 3 do nhóm chốt.

| # | Vấn đề | Đã chốt | Mã |
| --- | --- | --- | --- |
| 1 | Tổng điểm | 43 điều kiện, 180 điểm; trần thưởng chung 168; mục Hội trại, BK SmartCampus trần 10, chỉ tính giải cao nhất | Q1, Q2, L7 |
| 2 | Kỳ đánh giá | Một kỳ cả năm học; tính hoạt động từ 01/9/2026 đến 31/7/2027; hạn cuối nộp hồ sơ 07/8/2027 | Q3 |
| 3 | Điểm trừ | Chỉ một mức có trong file: trừ 2 điểm/lần khi không triệu tập theo yêu cầu; không có lỗi trừ nào khác. Trừ vào tổng điểm: tổng = điểm tiêu chí + điểm thưởng − điểm trừ | Q6 |
| 4 | Xếp loại | Từ 80 điểm là Tiên tiến, dưới 80 là "Chưa đạt danh hiệu". Xuất sắc bằng 20% số đơn vị Tiên tiến, làm tròn xuống. Đồng điểm ở suất cuối: xét điểm bộ tiêu chí không tính thưởng, vẫn bằng thì Hội đồng thi đua quyết định | Q8, Q9, Q11 |
| 5 | Tính trùng | Một hoạt động chỉ tính cho một điều kiện hoặc một mục thưởng tổ chức hoạt động. Mục thưởng ghi nhận kết quả và điều động quân số tính độc lập. Điều kiện 14.6 là ngoại lệ, xem dòng 1 của phần dưới | Q13 |

## Các mục còn treo của bộ tiêu chí

Chủ repo chốt ngày 30/12/2026 để hệ thống chạy được, dựa trên file bộ tiêu chí và hai sheet Đoàn trường đang dùng. **Đoàn trường chưa xác nhận phần này.** Nếu Đoàn trường quyết khác thì sửa file Excel cấu hình và chốt phiên bản mới trước khi LCĐ đầu tiên mở hồ sơ; sau đó hệ thống không cho chốt phiên bản mới.

| # | Mục | Đã chốt | Căn cứ | Mã |
| --- | --- | --- | --- | --- |
| 1 | 14.6 BK UNION HUB | Đếm số hoạt động có điểm danh: dưới 5 được 0, đúng 5 được 10, từ 6 được 15. Không tính theo tỷ lệ %, không cần ảnh. Hoạt động đã tính cho điều kiện khác vẫn được đếm ở đây | Nguyên tắc chấm ghi theo số hoạt động. Điều kiện này chấm việc dùng hệ thống để điểm danh, không chấm việc tổ chức; nếu cấm tính trùng thì LCĐ phải tổ chức thêm 5 đến 6 hoạt động chỉ để điểm danh | C1, Q13 |
| 2 | 1.1 Bài học tập và làm theo Bác | Giữ mốc 5 bài: từ 5 bài được 5, từ 2 đến 4 bài được 2, dưới 2 bài được 0 | Chủ repo chọn ngày 29/12/2026, theo file đã chốt. Sheet theo dõi đang ghi 3 bài được 5 điểm nên cần sửa lại sheet | L1 |
| 3 | 2.2 Chia sẻ bài | Đủ 100%: 3 điểm; từ 70% đến dưới 100%: 2; dưới 70%: 0. Văn phòng Đoàn trường theo dõi mốc 48 giờ, LCĐ không kê khai | Lấp khoảng trống giữa hai mức có trong file | C2 |
| 4 | 4.2 Gương thanh niên tiên tiến | Tuần 6 trong lịch (LCĐ khoa Hóa, Môi trường và Khoa học sự sống) hiểu là 11/01 đến 17/01/2027 | Sheet ghi trùng ngày với tuần 9, trong khi các tuần nối tiếp nhau và chỉ thiếu đúng khoảng này. Cần sửa lại sheet | |
| 5 | 16.3 Bảo vệ nền tảng tư tưởng | Đủ là đăng hết số bài được giao trong lịch phân công; lịch năm nay giao mỗi LCĐ 1 bài | Sheet xếp 9 tuần cho 9 LCĐ, mỗi tuần một LCĐ | C3 |
| 6 | 7.1 Cuộc thi ý tưởng sáng tạo | Có bài dự thi: 5 điểm; không có: 0 | "Đạt điều kiện: 0 điểm" trong file gốc là lỗi đánh máy | L2 |
| 7 | 8.1 Chủ quyền biển đảo | Tự tổ chức thì nộp kế hoạch, báo cáo, link bài; tham gia theo điều động thì không cần minh chứng | Giống các điều kiện cùng kiểu | L6 |
| 8 | 9.1 Hỗ trợ Sinh viên 5 tốt | 3 điểm khi có danh sách tham gia và ít nhất một kết quả kiểm chứng được; 2 điểm khi chỉ có kế hoạch, thư ngỏ hoặc bài chia sẻ | Cụ thể hóa mức "có kết quả cụ thể" của file | C4 |
| 9 | 11.3 Tập huấn AI | Đạt khi có từ 20% số đoàn viên tham gia; số đoàn viên lấy như dòng 10 | File ghi tối thiểu 20% | C5 |
| 10 | 18.1 Cuộc thi trực tuyến | Đúng bằng mốc thì tính vào mức cao hơn. Số đoàn viên lấy từ Phần mềm Quản lý đoàn viên tại ngày mở kỳ, Đoàn trường nhập một lần và dùng cho cả kỳ | File bỏ sót đúng 10% và đúng 20% | L4, Q14 |
| 11 | 18.3 Liên hoan tài năng, Miss & Mr UD | Từ 2 tiết mục: 5 điểm; 1 tiết mục: 2; không có: 0; không chia theo số đoàn viên | Các mức khác của điều kiện không chia theo quy mô | L5 |
| 12 | Thưởng điều động quân số | Dưới 30%: 0 điểm | File thiếu mức này | L8 |
| 13 | Thưởng giấy khen | Tính cả giấy khen và bằng khen; cá nhân và tập thể cùng mức | File dùng lẫn hai từ | L9 |
| 14 | Thưởng Sinh viên 5 tốt cấp ĐHĐN, Thành phố | Từ 1 đến 4 sinh viên: 7 điểm; không có: 0 | Không có ai đạt thì không có thưởng | L10 |
| 15 | Thưởng phối hợp tổ chức và ba mục Sinh viên 5 tốt | Đoàn trường tự nhập số liệu, LCĐ không kê khai | File ghi không yêu cầu LCĐ đăng tải minh chứng | |

## Nhập và chốt bộ tiêu chí

Chủ repo chốt ngày 29/12/2026 khi làm [issue 13](https://github.com/cat1454/lcd-scoring/issues/13).

| # | Vấn đề | Đã chốt |
| --- | --- | --- |
| 1 | Cấu hình chấm | Kiểu chấm, tham số, nguồn dữ liệu và loại minh chứng của từng điều kiện nằm ở các sheet thêm vào một bản sao của file Excel bộ tiêu chí; file gốc giữ nguyên |
| 2 | Kỳ đánh giá | Năm học, khoảng ngày tính hoạt động và hạn nộp hồ sơ nằm ở sheet "Kỳ đánh giá" trong cùng file Excel đó |
| 3 | Chốt phiên bản mới | Khi đã có LCĐ mở hồ sơ trong năm học thì không chốt được phiên bản mới của bộ tiêu chí. Hồ sơ được mở lúc nào: xem dòng 16 của phần dưới |

## Quy tắc nộp hồ sơ của LCĐ

Chủ repo chốt ngày 29/12/2026 (dòng 9 đến 15 ngày 30/12/2026, dòng 16 đến 19 ngày 31/12/2026): dòng 1 đến 4 ở [issue 41](https://github.com/cat1454/lcd-scoring/issues/41), theo các phương án 1B, 2B, 3B, 4B; dòng 5 đến 8 ở [issue 51](https://github.com/cat1454/lcd-scoring/issues/51), theo các phương án 1A, 2B, 3A, 4A; dòng 9 ở [issue 70](https://github.com/cat1454/lcd-scoring/issues/70), theo các phương án 1A, 2A; dòng 10 đến 12 ở [issue 76](https://github.com/cat1454/lcd-scoring/issues/76), theo các phương án 1A, 2A, 3A; dòng 13 ở [issue 83](https://github.com/cat1454/lcd-scoring/issues/83), theo phương án A; dòng 14 và 15 ở [issue 79](https://github.com/cat1454/lcd-scoring/issues/79), theo các phương án 1A, 2A; dòng 16 và 17 ở [issue 87](https://github.com/cat1454/lcd-scoring/issues/87), theo các phương án 1A, 2A; dòng 18 và 19 ở [issue 92](https://github.com/cat1454/lcd-scoring/issues/92), theo các phương án 1A, 2A.

| # | Vấn đề | Đã chốt |
| --- | --- | --- |
| 1 | Gửi khi thiếu minh chứng | Vẫn gửi được, kèm cảnh báo số điều kiện còn thiếu. Điều kiện thiếu giữ trạng thái "Chưa nộp" và điểm tự chấm là 0; điều kiện đủ minh chứng bắt buộc mới sang "Đã nộp" |
| 2 | Rút hồ sơ | LCĐ rút được cả hồ sơ khi còn trước hạn nộp và Đoàn trường chưa lưu điểm hay phản hồi nào cho điều kiện hoặc mục thưởng LCĐ đã nộp. Lần rút được ghi nhật ký kèm lý do |
| 3 | Trạng thái cả hồ sơ | Hệ thống tự suy ra theo bảng dưới, không ai chọn tay |
| 4 | Đếm tiến độ | Ghi "Đã kê khai đủ X / Y điều kiện", chỉ đếm điều kiện LCĐ phải kê khai, bỏ các điều kiện Đoàn trường tự chấm. Một điều kiện là đủ khi có link minh chứng bắt buộc, hoặc đã chọn hình thức không cần minh chứng, hoặc đã khai danh sách hoạt động (điều kiện 14.6). Y do hệ thống tính từ bộ tiêu chí |
| 5 | Điều kiện 7.1, 8.2, 8.3, 13.1 | Đoàn trường tự chấm, LCĐ không kê khai trên hệ thống. Danh sách tham gia LCĐ gửi về Văn phòng Đoàn như file bộ tiêu chí ghi, ngoài hệ thống |
| 6 | Một link cho nhiều loại minh chứng | Một link, ví dụ link thư mục Drive, tính được cho nhiều loại. LCĐ tự đánh dấu link đó gồm những loại nào, Đoàn trường kiểm khi chấm |
| 7 | Lưu việc rút hồ sơ | Ghi thời điểm rút, người rút và lý do ngay ở lần gửi (`DossierSubmission`), và vẫn ghi nhật ký |
| 8 | Điểm 0 cho điều kiện LCĐ không nộp | Sau hạn nộp, Đoàn trường bấm một nút để ghi điểm chính thức 0 cho mọi điều kiện LCĐ phải kê khai mà không nộp. Người chấm là tài khoản Đoàn trường, có ghi nhật ký |
| 9 | Link bài đăng hoặc hình ảnh | Có link bài đăng trên fanpage, hoặc link Drive chứa ảnh, là đủ; không cần cả hai. Áp dụng cho mọi mục có loại minh chứng `link_or_photo`: 6.4, 10.1, thưởng Đổi mới sáng tạo và Khởi nghiệp, cùng 7 mục thưởng giấy khen, bằng khen, đạt giải và vào chung kết. Minh chứng khác của mục đó, như kế hoạch, báo cáo hay quyết định công nhận, vẫn phải nộp. Đoàn trường vẫn trả lại để bổ sung được |
| 10 | Mẫu số của tổng tự chấm | Chỉ tính các điều kiện LCĐ tự chấm; phần Đoàn trường chấm để dòng riêng kèm điểm tối đa. Hệ thống tự cộng từ bộ tiêu chí, với bộ 2026–2027 là 142 và 38 trên tổng 180 |
| 11 | Điểm tự chấm | Chỉ nhận số nguyên từ 0 đến điểm tối đa của điều kiện |
| 12 | Ô điểm bỏ trống | Điều kiện đủ minh chứng mà chưa nhập điểm thì báo "Chưa nhập điểm" và chưa cho gửi; muốn 0 điểm thì nhập 0. Điều kiện thiếu minh chứng vẫn theo dòng 1 |
| 13 | Gửi lại khi mới bổ sung một phần | Gửi lại được phần đã bổ sung, kèm cảnh báo số điều kiện còn lại. Điều kiện chưa bổ sung giữ trạng thái "Cần bổ sung" và gửi tiếp được tới hạn bổ sung của điều kiện đó. Chưa bổ sung điều kiện nào thì không gửi lại được |
| 14 | Mục thưởng trong trạng thái cả hồ sơ | Mục thưởng LCĐ đã nộp được xét như một điều kiện: bị trả lại thì hồ sơ là "Cần bổ sung", chưa có điểm chính thức thì hồ sơ chưa là "Đã chấm". Bỏ qua mục thưởng LCĐ không kê khai và mục Đoàn trường tự nhập số liệu |
| 15 | Mục thưởng khi rút hồ sơ | Đoàn trường đã lưu điểm hoặc phản hồi cho một mục thưởng LCĐ đã nộp thì không rút được hồ sơ, giống như với điều kiện |
| 16 | Tạo hồ sơ | Hệ thống tự tạo hồ sơ của một LCĐ khi LCĐ đó lưu lần đầu; chỉ mở xem thì chưa tạo. Đoàn trường nhập điểm hoặc số liệu, kể cả số đoàn viên, cho LCĐ chưa có hồ sơ thì hệ thống cũng tạo, và cũng tính là đã mở hồ sơ. Vì vậy phải chốt xong bộ tiêu chí rồi mới nhập số liệu |
| 17 | Nhật ký khi lưu nháp | Lưu nháp và tạo hồ sơ không ghi nhật ký. Gửi, rút và gửi lại thì ghi, kèm điểm tự chấm cũ và mới. Lý do khi gửi và gửi lại do hệ thống tự điền, ví dụ "Gửi hồ sơ lần 1"; lý do khi rút do LCĐ nhập. Nội dung mọi lần đã gửi được giữ nguyên |
| 18 | Quá hạn bổ sung | Đoàn trường chấm điều kiện đó theo minh chứng của lần gửi gần nhất; hệ thống không tự cho 0 điểm. Phần LCĐ đã sửa mà chưa gửi lại thì không được tính, màn Phản hồi cảnh báo điều này trước hạn. Còn hạn bổ sung thì Đoàn trường chưa chấm được điều kiện đang "Cần bổ sung". Muốn gia hạn thì trả lại lần nữa với hạn mới. Quá hạn mà chưa chấm thì vẫn là "Cần bổ sung" |
| 19 | Xác nhận Ban Chấp hành khi gửi lại | Lần gửi nào cũng phải xác nhận Ban Chấp hành LCĐ đã họp xét điểm tự chấm, kể cả gửi lại sau khi bổ sung. Chưa xác nhận thì máy chủ không cho gửi |

Trạng thái cả hồ sơ: xét từ trên xuống, lấy dòng đúng đầu tiên.

| Thứ tự | Nhãn | Khi nào |
| --- | --- | --- |
| 1 | Chưa gửi | Chưa gửi lần nào, hoặc đã rút |
| 2 | Cần bổ sung | Còn ít nhất một điều kiện đang bị trả lại |
| 3 | Đã chấm | Mọi điều kiện đã có điểm chính thức |
| 4 | Đang chấm | Đoàn trường đã lưu điểm hoặc phản hồi cho ít nhất một điều kiện LCĐ nộp |
| 5 | Đã gửi | Các trường hợp còn lại |

Điểm Đoàn trường tự nhập từ phần mềm khác không làm hồ sơ thành "Đang chấm". Trong bảng này, "điều kiện" gồm cả mục thưởng LCĐ đã nộp (dòng 14).

## Thẩm định và chấm điểm

Chủ repo chốt ngày 02/01/2027 ở [issue 129](https://github.com/cat1454/lcd-scoring/issues/129), theo các phương án 1A, 2A, 3A, 4A.

| # | Vấn đề | Đã chốt |
| --- | --- | --- |
| 1 | Điểm chính thức | Cho phép số thập phân không âm, không vượt điểm tối đa của mục. Điểm tự chấm vẫn chỉ nhận số nguyên (dòng 11 của "Quy tắc nộp hồ sơ của LCĐ") |
| 2 | Sửa điểm đã chấm | Trước khi công bố, mục chưa khóa thì Đoàn trường sửa lại điểm được, bắt buộc nhập lý do; cũng trả lại mục đã chấm để bổ sung được, khi đó xóa điểm chính thức hiện tại, người chấm và lúc chấm, bắt buộc có lý do và hạn bổ sung. Cả hai đều ghi nhật ký. Lưu điểm lần đầu mà điểm chính thức bằng hoặc cao hơn điểm tự chấm, hoặc mục do Đoàn trường tự chấm, thì được để trống lý do: hồ sơ không lưu lý do, nhật ký tự ghi "Lưu điểm thẩm định". Điểm thấp hơn điểm tự chấm vẫn bắt buộc có lý do |
| 3 | Nút ghi điểm 0 sau hạn nộp | Đặt ở màn Tổng quan, bấm cho từng LCĐ hoặc cả kỳ. Chỉ ghi 0 cho điều kiện LCĐ phải kê khai, đang "Chưa nộp" và đã quá hạn nộp của điều kiện đó; bỏ qua mục thưởng và mục trừ. LCĐ chưa có hồ sơ thì hệ thống tạo hồ sơ trước |
| 4 | Số đoàn viên | Trong phần thẩm định có ô để Đoàn trường nhập tay số đoàn viên chốt của từng LCĐ; chưa có hồ sơ thì tạo, có ghi nhật ký, khóa sau khi công bố. Khi có phần nhập số liệu ngoài thì nhập Excel vào cùng chỗ lưu này |

## Xếp hạng và công bố

Chủ repo chốt ngày 02/01/2027 ở [issue 107](https://github.com/cat1454/lcd-scoring/issues/107), theo các phương án 1A, 2A, 3A, 4A. Cách xếp loại và số suất Xuất sắc: xem dòng 4 của "Quy tắc chấm đã chốt".

| # | Vấn đề | Đã chốt |
| --- | --- | --- |
| 1 | Bằng tổng điểm | Cùng hạng, hạng sau bỏ cách: 1, 2, 2, 4. Riêng ở suất Xuất sắc cuối thì xét điểm bộ tiêu chí, vẫn bằng thì Hội đồng thi đua quyết định; đơn vị được suất xếp trên |
| 2 | Điều kiện để công bố | Mọi LCĐ đã có điểm chính thức cho mọi điều kiện và mọi mục thưởng đã nộp. Điều kiện không nộp thì Đoàn trường bấm nút ghi điểm 0 trước (dòng 8 của "Quy tắc nộp hồ sơ của LCĐ"). Còn thiếu thì máy chủ không cho công bố, màn Xếp loại liệt kê phần thiếu |
| 3 | Số bước công bố | Một bước: Đoàn trường bấm "Chốt và công bố" thì điểm bị khóa, LCĐ thấy kết quả của mình và bảng xếp hạng đầy đủ. Không có bước công bố điểm tạm |
| 4 | Sửa sau khi công bố | Đoàn trường mở lại được, bắt buộc nhập lý do và có ghi nhật ký. Trong lúc mở lại thì LCĐ không thấy kết quả; sửa xong phải công bố lại |

## Điểm thay thế tài liệu cũ

Các tài liệu dưới đây là bản sao toàn văn nên giữ nguyên nội dung; khi khác nhau thì theo bảng này.

| Điểm | Tài liệu cũ ghi | Áp dụng |
| --- | --- | --- |
| Lưu minh chứng | Kho S3, tải file lên (kế hoạch nhóm G3, M07) | Chỉ lưu link Google Drive |
| Phân quyền | 4 vai trò (kế hoạch nhóm M02, phân tích mục 4) | 2 cấp: Đoàn trường và LCĐ |
| Giao cán bộ thẩm định | Có màn riêng (wireframe 05, sơ đồ nghiệp vụ bước 1) | Bỏ khỏi bản đầu |
| Số LCĐ | Khoảng 15 (kế hoạch nhóm G5) | 9, theo danh sách trong `src/config/units.ts` |
| Duyệt PR | Người dự phòng của module | Chủ repo bắt buộc duyệt; người dự phòng góp ý |
| Chia việc | Bảng M01–M12 | Theo module trong [AGENTS.md](../AGENTS.md), mỗi module một người |
| Đăng ký kế hoạch (M06, Q5) | Có trong lộ trình, duyệt trên hệ thống | Lùi, không làm trong bản đầu; nộp link kế hoạch đã duyệt |
| Phúc khảo (M11, Q12) | Có trong lộ trình | Lùi, không làm trong bản đầu |
| Rút hồ sơ | "Khi chưa ai mở thẩm định" (phân tích mục 5); sau khi gửi chỉ sửa được khi Đoàn trường trả lại (wireframe 11) | Rút được trước hạn nộp, khi Đoàn trường chưa lưu điểm hay phản hồi nào cho điều kiện hoặc mục thưởng LCĐ đã nộp |
| Công bố điểm | Công bố điểm tạm trước, chốt kỳ sau; LCĐ chỉ thấy bảng xếp hạng đầy đủ sau khi chốt kỳ (phân tích mục 5, mục 7, Q15) | Công bố một bước, công bố xong LCĐ thấy bảng đầy đủ |
| Đếm tiến độ | Trên toàn bộ 43 điều kiện (wireframe 09, 11) | Chỉ đếm điều kiện LCĐ phải kê khai |
| Tổng tự chấm | Ghi trên 180 (wireframe 11) | Chỉ ghi trên phần LCĐ tự chấm |
| Mục LCĐ không cần kê khai | Không có 7.1, 8.2, 8.3, 13.1 (phân tích mục 3) | Thêm bốn điều kiện này vào danh sách |
| Tham số quy tắc K1–K10 | Ví dụ `snake_case` tiếng Việt và `dieu_kien` dạng chuỗi (phân tích mục 2, 8.2, 8.3) | Dùng `camelCase` tiếng Anh (`type`, `tiers`, `condition: { operator, threshold }`, bắt buộc `numerator`/`denominator` ở K5...) theo `src/modules/scoring/types.ts` |

## Câu còn mở

Để sau, chưa chặn việc nào: trường có cấp máy chủ cho giai đoạn chính thức không; mỗi năm minh chứng bao nhiêu GB và giữ bao nhiêu năm; có quy định dữ liệu phải đặt tại Việt Nam hay cần hóa đơn không.
