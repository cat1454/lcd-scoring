# Phân tích yêu cầu hệ thống chấm điểm thi đua Liên chi đoàn, năm học 2026–2027

> Bản sao toàn văn từ tài liệu gốc trên Claude, lấy ngày 25/12/2026. Khi bản gốc thay đổi, cập nhật lại file này.

> **Một số điểm đã được thay thế**, xem mục "Điểm thay thế tài liệu cũ" trong [các quyết định đã chốt](quyet-dinh-da-chot.md).

25 thg 12, 2026 · @pipi

Bộ tiêu chí thực tế có 7 tiêu chí, 18 nội dung, 43 điều kiện và tổng 180 điểm, cộng 14 mục điểm thưởng có trần chung 168 điểm. Hệ thống cần cấu hình được 10 kiểu quy tắc chấm và 5 nguồn dữ liệu khác nhau thì mới không phải sửa code khi quy chế đổi. Tài liệu đánh dấu nguồn từng ý: **(file)** là lấy từ file Bộ tiêu chí, **(đặc tả)** là từ đặc tả yêu cầu, **(suy luận)** là đề xuất hoặc cách hiểu của người phân tích, cần Đoàn trường xác nhận. Mọi điểm chưa rõ và lỗi trong file đã được chốt tạm ở mục 8 (trừ phần điểm trừ), và cả tài liệu đi theo các quyết định đó.

## 1. Cấu trúc bộ tiêu chí

Đơn vị chấm nhỏ nhất là **Điều kiện**. Cây dữ liệu: Kỳ đánh giá → Bộ tiêu chí (có phiên bản) → Tiêu chí → Nội dung → Điều kiện. Điểm thưởng và điểm trừ là hai nhánh riêng, không nằm trong 180 điểm (file).

| Tiêu chí | Nội dung | Số điều kiện | Điểm tối đa |
| --- | --- | --- | --- |
| 1. Công tác giáo dục | ND 1 đến 5 | 10 | 32 |
| 2. Phong trào hành động cách mạng | ND 6 đến 8 | 9 | 52 |
| 3. Đồng hành với thanh niên | ND 9 đến 11 | 6 | 21 |
| 4. Công tác quốc tế thanh niên | ND 12 | 1 | 4 |
| 5. Xây dựng tổ chức Đoàn, tham gia xây dựng Đảng | ND 13 đến 16 | 11 | 45 |
| 6. Thông tin phục vụ chỉ đạo, điều hành | ND 17 | 1 | 3 |
| 7. Chương trình của Đoàn TN, Hội SV ĐHĐN | ND 18 | 5 | 23 |
| **Tổng** | 18 nội dung | **43** | **180** |

Các số trên đếm từ file. Dòng tiêu đề của file ghi “46 điều kiện; 167 điểm”, không khớp; hệ thống dùng 43 điều kiện, 180 điểm (Q1, mục 8).

Mỗi Điều kiện cần các trường sau (suy luận, gom từ các cột của file và đặc tả):

| Trường | Ý nghĩa | Ví dụ từ file |
| --- | --- | --- |
| Mã, thứ tự | Mã ổn định để xuất báo cáo | TC1.ND1.1 |
| Nội dung điều kiện | Văn bản gốc | “Mỗi LCĐ viết ít 03 bài...” |
| Điểm tối đa (trần) | Điểm không vượt quá | 5 |
| Kiểu chấm + tham số | Xem mục 2 | Bậc theo số lượng |
| Nguồn dữ liệu, người chấm | Xem mục 3 | LCĐ kê khai, Đoàn trường thẩm định |
| Yêu cầu kết quả | Cột “Yêu cầu trong đánh giá” | Không quá 1 bài/tuần |
| Yêu cầu minh chứng theo hình thức | Có thể khác nhau giữa tự tổ chức và tham gia | Tham gia: không cần; tự tổ chức: kế hoạch, báo cáo, link bài |
| Ràng buộc nhận diện minh chứng | Logo ĐHĐN, logo Đoàn | ND 1.1, 4.2, 16.3 |
| Khung thời gian hợp lệ | Ngày bắt đầu, kết thúc của hoạt động được công nhận | ND 3.2: 20 đến 27/7/2027 |
| Hạn nộp, hạn bổ sung | Theo kỳ hoặc riêng từng điều kiện (đặc tả) |  |
| Liên kết dữ liệu ngoài | Sheet phân công, phần mềm khác | Google Sheet phân công đăng bài |

## 2. Các kiểu quy tắc chấm trong file

File có 10 kiểu chấm. Đề xuất (suy luận): mỗi điều kiện chọn một kiểu, tham số lưu dạng dữ liệu có kiểm tra theo kiểu, không dùng ngôn ngữ công thức tự do ở bản đầu. Luôn có thêm kiểu “Nhập điểm trực tiếp” để dùng khi quy chế có luật mới chưa mô hình được.

| Kiểu | Cách chấm | Điều kiện trong file | Tham số cần cấu hình |
| --- | --- | --- | --- |
| K1. Đạt / không đạt | Đạt thì được đủ điểm, không đạt 0 | 3.1, 3.3, 6.2, 6.4, 7.2, 9.2, 10.1, 11.2, 11.3, 13.1, 14.1, 14.2, 15.1, 16.1, 16.2, 16.3, 17.1, 7.1 | Điểm khi đạt |
| K2. Bậc theo số lượng | Đếm số bài, sản phẩm, tiết mục, hoạt động rồi tra bậc | 1.1 (≥5 bài: 5; ≥2: 2), 4.2, 14.6 (dưới 5 hoạt động: 0; 5 hoạt động: 10; từ 6: 15), 18.2, 18.3, 18.4, 18.5 | Bảng bậc \[từ, đến) → điểm; luật đếm (ví dụ tối đa 1 bài/tuần) |
| K3. Bậc theo tỷ lệ % | Tử số / mẫu số rồi tra bậc | 2.1 (trung bình cộng tỷ lệ của nhiều nghị quyết), 2.2, 8.2, 14.3, 14.4, 14.5 | Nguồn tử số, mẫu số, cách gộp nhiều đợt, bảng bậc có ghi rõ biên có bao gồm hay không |
| K4. Theo hình thức tham gia | Tự tổ chức và tham gia theo điều động được điểm khác nhau, minh chứng khác nhau | 3.2, 4.1, 5.1, 5.2, 11.1 (3 / 2 hoặc 1), 8.1 (3 / 1), 12.1 (4 / 2); 3.1 cả hai đều 3 | Điểm và yêu cầu minh chứng cho từng hình thức |
| K4 + K3 kết hợp | Tự tổ chức: đủ điểm; tham gia: tra bậc theo % số lượng điều động | 6.3 Mùa hè xanh (tự tổ chức 12; tham gia 100%: 12; vượt 100%: 10; 70% đến dưới 100%: 5; 50% đến dưới 70%: 3) | Như K4, mỗi hình thức có thể là một kiểu con |
| K5. Bậc theo quy mô đơn vị | Chọn bảng bậc theo thuộc tính của LCĐ, rồi tra tỷ lệ | 18.1 (LCĐ từ 1000 đoàn viên và LCĐ dưới 1000 đoàn viên có ngưỡng % khác nhau) | Thuộc tính phân nhóm, ngưỡng nhóm, ngày chốt số đoàn viên, bảng bậc từng nhóm |
| K6. Điểm theo lần thứ | Lần thứ n được số điểm riêng, cộng dồn | 6.1 Chủ nhật xanh (lần 1: 1; lần 2: 1; lần 3: 2; lần 4: 2; trần 6) | Danh sách điểm theo lần, trần |
| K7. Mỗi mục × điểm, có trần | Cộng dồn từng lần, cắt ở trần | Thưởng: phối hợp tổ chức (5/hoạt động, trần 10), đổi mới sáng tạo (7, trần 21), giấy khen TW (3, trần 9), Thành Đoàn (2, trần 8), ĐHĐN (1, trần 8), SV5T TW (7/sinh viên, trần 15), chung kết khởi nghiệp (5/đội, trần 15), chung kết khác (2/cá nhân, 4/đội, trần 8) | Điểm mỗi mục (có thể theo loại mục), trần |
| K8. Theo hạng giải | Điểm theo Nhất, Nhì, Ba, KK; gộp lấy cao nhất hoặc cộng dồn | Hội trại, BK SmartCampus (chỉ lấy cao nhất: 10/7/5/3, trần 10); cuộc thi theo kế hoạch (5/4/3/2 mỗi cuộc thi, trần 15); cuộc thi còn lại (4/3/2/1, trần 15) | Điểm từng hạng, cách gộp (max hoặc tổng), trần |
| K9. Mức định tính | Cán bộ thẩm định chọn một mức có mô tả | 9.1 (có kết quả cụ thể: 3; chỉ trên giấy tờ hoặc share bài: 2; danh sách kiểm ở C4) | Danh sách mức, mô tả, điểm |
| K10. Trừ điểm mỗi lần vi phạm | Mỗi sự kiện trừ một số điểm | Thưởng “điều động quân số”: trừ 2 điểm/lần không triệu tập theo yêu cầu | Điểm trừ mỗi lần; cách trừ chờ Đoàn trường quy định (Q6) |

Ví dụ tham số cho hai điều kiện khó nhất (suy luận):

```json
{
  "ma": "TC7.ND18.1",
  "kieu": "BAC_THEO_QUY_MO",
  "tran": 5,
  "phan_nhom": {"thuoc_tinh": "so_doan_vien", "ngay_chot": "ngay_mo_ky"},
  "tu_so": "so_doan_vien_tham_gia",
  "mau_so": "so_doan_vien",
  "nhom": [
    {"dieu_kien": ">=1000", "bac": [{"tu": 10, "diem": 5}, {"tu": 5, "den": 10, "diem": 3}, {"tu": 1, "den": 5, "diem": 2}, {"tu": 0, "den": 1, "diem": 0}]},
    {"dieu_kien": "<1000", "bac": [{"tu": 20, "diem": 5}, {"tu": 10, "den": 20, "diem": 3}, {"tu": 5, "den": 10, "diem": 2}, {"tu": 0, "den": 5, "diem": 0}]}
  ],
  "ghi_chu": "tu bao gồm, den không bao gồm (mục 8)"
}
```

```json
{
  "ma": "TC2.ND6.3",
  "kieu": "THEO_HINH_THUC",
  "tran": 12,
  "hinh_thuc": {
    "tu_to_chuc": {"kieu": "DAT_KHONG_DAT", "diem": 12, "minh_chung": ["ke_hoach_da_duyet", "bao_cao_tong_ket", "link_fanpage"]},
    "tham_gia": {"kieu": "BAC_THEO_TY_LE", "tu_so": "so_tham_gia", "mau_so": "so_dieu_dong", "minh_chung": [],
      "bac": [{"tu": 100, "bao_gom_tu": false, "diem": 10}, {"bang": 100, "diem": 12}, {"tu": 70, "den": 100, "diem": 5}, {"tu": 50, "den": 70, "diem": 3}]}
  }
}
```

Nguyên tắc chung cho bảng bậc (suy luận): mỗi bậc ghi rõ biên dưới, biên trên và có bao gồm biên hay không, vì file có chỗ dùng “trên 10%” và “từ 5% đến dưới 10%” để lại khoảng hở. Hệ thống nên kiểm tra khi lưu cấu hình và cảnh báo nếu các bậc có khoảng hở hoặc chồng nhau. Mặc định, giá trị đúng bằng biên dưới thuộc bậc cao hơn (mục 8).

## 3. Nguồn dữ liệu và người chấm

Kiểu chấm trả lời “tính điểm thế nào”, còn nguồn dữ liệu trả lời “ai nhập, căn cứ vào đâu”. Hai chiều này độc lập, nên mỗi điều kiện cần cấu hình cả hai (suy luận).

| Nguồn | LCĐ làm gì | Đoàn trường làm gì | Điều kiện trong file |
| --- | --- | --- | --- |
| N1. LCĐ kê khai, nộp minh chứng | Khai hoạt động, tải minh chứng, tự chấm | Thẩm định, chấm điểm chính thức | Phần lớn điều kiện tự tổ chức; 6.2, 6.4, 7.2, 9.1, 9.2, 10.1, 11.2, 11.3, 16.1, 16.2; thưởng giấy khen, giải thưởng, đổi mới sáng tạo, chung kết |
| N2. LCĐ dán link vào sheet ngoài, Đoàn trường đối chiếu | Cập nhật link bài vào Google Sheet phân công đăng bài | Đối chiếu sheet, kiểm logo và tần suất đăng | 1.1, 4.2, 16.3 |
| N3. Đoàn trường theo dõi điều động, triệu tập | Gửi danh sách người tham gia (một số mục) | Chấm theo sổ điều động | Hình thức “tham gia” của K4; 2.2, 7.1, 8.2, 8.3, 13.1; thưởng điều động quân số |
| N4. Đoàn trường chủ động lấy số liệu cuộc thi | Nộp link bài triển khai | Lấy số liệu từ ban tổ chức | 18.1, 18.2, 18.4 |
| N5. Đoàn trường hoặc Đoàn ĐHĐN tự chấm từ hệ thống khác | Không kê khai | Nhập điểm hoặc nhập số liệu từ Phần mềm Quản lý đoàn viên, BK UNION HUB | 14.1 đến 14.5, 15.1 (Phần mềm QLĐV); 17.1 (Văn phòng Đoàn ĐHĐN); 14.6 (BK UNION HUB; LCĐ chỉ khai danh sách hoạt động, không nộp ảnh, theo C1) |

### Mục LCĐ không cần kê khai

Các mục sau LCĐ chỉ xem, không nộp gì. Hệ thống nên hiển thị chúng ở trạng thái “Chờ Đoàn trường chấm” để LCĐ vẫn thấy đủ 180 điểm (suy luận).

- Điều kiện 14.2, 14.3, 14.4, 14.5, 15.1: file ghi rõ không yêu cầu minh chứng, Đoàn trường căn cứ Phần mềm Quản lý đoàn viên (file).
- Điều kiện 14.1: các ô yêu cầu và minh chứng để trống; hiểu là Đoàn trường chấm từ Phần mềm QLĐV (suy luận).
- Điều kiện 17.1: Văn phòng Đoàn ĐHĐN tự chấm (file).
- Điều kiện 2.2: minh chứng “Không yêu cầu”; hiểu là Đoàn trường tự theo dõi việc chia sẻ trong 48 giờ (chốt tạm ở C2).
- Thưởng phối hợp tổ chức, thưởng điều động quân số, thưởng SV5T cấp Trường, cấp ĐHĐN và Thành phố, cấp Trung ương: “Không yêu cầu LCĐ đăng tải minh chứng” (file).
- Phần “tham gia theo điều động” của các điều kiện kiểu K4: không yêu cầu minh chứng, nhưng LCĐ vẫn cần chọn hình thức đã thực hiện (file, suy luận).

Điều kiện 14.6, 18.1, 18.2, 18.4 là trường hợp lai: LCĐ khai danh sách hoạt động hoặc nộp link bài triển khai, còn số liệu chấm do Đoàn trường lấy.

## 4. Vai trò và phân quyền

Đặc tả nêu 2 cấp. Khi đối chiếu file thì cần tách thành 4 vai trò (suy luận).

| Vai trò | Quyền chính | Nguồn |
| --- | --- | --- |
| Quản trị Đoàn trường (Hội đồng thi đua) | Tạo kỳ, cấu hình bộ tiêu chí, phân công thẩm định, chốt điểm, khóa kỳ, xuất quyết định | Đặc tả |
| Cán bộ thẩm định | Chỉ thấy các mảng tiêu chí hoặc LCĐ được phân công; duyệt kế hoạch, duyệt minh chứng, trả bổ sung, nhập điểm thẩm định, nhập điểm thưởng, trừ | Đặc tả, tách vai trò là suy luận |
| Tài khoản LCĐ | Nộp kế hoạch xin duyệt, kê khai, nộp minh chứng, tự chấm, gửi thẩm định, giải trình | Đặc tả |
| Người nhập số liệu ngoài | Nhập điểm hoặc số liệu cho nhóm N5, ví dụ điều kiện 17.1 của Văn phòng Đoàn ĐHĐN | Suy luận; có thể để quản trị nhập hộ |

Quyền xem điểm đơn vị khác theo Q15 ở mục 8: trong lúc chấm, LCĐ chỉ thấy điểm của mình; toàn bảng xếp hạng mở sau khi chốt kỳ.

## 5. Vòng đời hồ sơ

Trạng thái đi theo từng điều kiện của từng LCĐ, như đặc tả yêu cầu: Chưa nộp → Đã nộp → Cần bổ sung → Đã duyệt → Đã khóa. Để chạy được bước phúc khảo trong đặc tả, cần thêm hai trạng thái “Đã chấm tạm” và “Đang giải trình” (suy luận).

| Từ | Sang | Ai làm | Điều kiện, ghi chú |
| --- | --- | --- | --- |
| Chưa nộp | Đã nộp | LCĐ | Trước hạn nộp; đủ minh chứng bắt buộc của hình thức đã chọn |
| Đã nộp | Chưa nộp | LCĐ | Rút lại khi chưa ai mở thẩm định (suy luận) |
| Đã nộp | Cần bổ sung | Cán bộ thẩm định | Bắt buộc ghi lý do; đặt hạn bổ sung |
| Cần bổ sung | Đã nộp | LCĐ | Trước hạn bổ sung; quá hạn thì chấm theo hồ sơ hiện có (suy luận) |
| Đã nộp | Đã chấm tạm | Cán bộ thẩm định | Nhập điểm thẩm định; bắt buộc lý do khi thấp hơn điểm tự chấm |
| Đã chấm tạm | Đang giải trình | LCĐ | Điểm thẩm định thấp hơn tự chấm; trong 5 ngày làm việc từ khi công bố tạm; một lần mỗi điều kiện (Q12) |
| Đang giải trình | Đã chấm tạm | Cán bộ thẩm định | Trả lời giải trình trong 5 ngày làm việc, giữ hoặc sửa điểm kèm lý do |
| Đã chấm tạm | Đã duyệt | Quản trị | Duyệt lần cuối |
| Đã duyệt | Đã khóa | Quản trị | Khóa cả kỳ; sau đó chỉ mở lại bằng thao tác có lý do và ghi nhật ký (suy luận) |

Các mục nhóm N5 không qua “Đã nộp”: đi thẳng từ “Chờ Đoàn trường chấm” sang “Đã chấm tạm” (suy luận).

Kế hoạch hoạt động (Q5) có vòng đời riêng: Nháp → Chờ duyệt → Đã duyệt hoặc Trả lại. Chỉ kế hoạch Đã duyệt mới gắn được làm minh chứng cho điều kiện.

Trạng thái của kỳ đánh giá (suy luận): Nháp → Đang nhận hồ sơ → Đang thẩm định → Công bố tạm và phúc khảo → Đã chốt → Đã khóa. Trạng thái kỳ quyết định thao tác nào được phép ở cấp điều kiện, ví dụ hết hạn nộp thì LCĐ chỉ sửa được mục đang “Cần bổ sung”.

Nhật ký thay đổi (đặc tả): mỗi lần đổi điểm, đổi trạng thái hoặc đổi cấu hình phải lưu người làm, thời điểm, giá trị cũ, giá trị mới và lý do. Nhật ký chỉ được thêm, không được sửa hoặc xóa (suy luận).

## 6. Minh chứng

- Loại minh chứng lặp lại nhiều nhất trong file: kế hoạch đã được Đoàn trường phê duyệt, báo cáo tổng kết, link bài trên fanpage LCĐ, danh sách sinh viên tham gia, hình ảnh, quyết định công nhận kết quả, danh sách có xác nhận của Chi bộ (file). Nên có danh mục loại minh chứng dùng chung để cấu hình từng điều kiện (suy luận).
- Một hoạt động có thể là căn cứ cho nhiều điều kiện, ví dụ một công trình thanh niên vừa là điều kiện 6.2 vừa có thể là thưởng “Đổi mới sáng tạo”. Đề xuất lưu Hoạt động là đối tượng riêng, gắn được vào nhiều điều kiện, và áp quy tắc tính trùng ở Q13: hệ thống cảnh báo khi cùng hoạt động bị gắn hai lần.
- “Kế hoạch đã được Đoàn trường phê duyệt” là điều kiện của rất nhiều mục. Theo Q5, việc phê duyệt kế hoạch làm trên hệ thống, nên minh chứng này tự có, không cần tải lại.
- Xem trực tiếp PDF và ảnh trên trình duyệt, đặt minh chứng cạnh điểm tự chấm và điểm thẩm định trên cùng màn hình (đặc tả).
- Một số ràng buộc cán bộ phải kiểm tay: có logo ĐHĐN và logo Đoàn, không quá 1 bài/tuần, khung ngày tổ chức. Nên hiện các ràng buộc này dạng danh sách kiểm cho cán bộ thẩm định (suy luận).

## 7. Tổng hợp và xếp loại

Cách tính (file, phần trần thưởng chung theo con số ghi trong file):

- Điểm tiêu chí = tổng điểm 43 điều kiện, mỗi điều kiện không vượt trần của nó; tối đa 180.
- Điểm thưởng = tổng điểm các mục thưởng, mỗi mục không vượt trần của nó, cả phần thưởng không vượt trần chung (file ghi 168).
- Điểm trừ: file chỉ có mức trừ 2 điểm/lần khi không triệu tập theo yêu cầu; danh mục lỗi khác và cách trừ chờ Đoàn trường quy định (Q6).
- Tổng điểm = điểm tiêu chí + điểm thưởng − điểm trừ.

Xếp loại (file, mốc có thể điều chỉnh nên phải cấu hình được):

- **Tiên tiến**: tổng điểm từ 80 trở lên, gồm cả điểm tiêu chí và điểm thưởng.
- **Xuất sắc**: những đơn vị có điểm cao nhất trong nhóm Tiên tiến, số lượng không quá 20% số đơn vị Tiên tiến.

Mặc định đã chốt tạm (Q8, Q9, Q11 ở mục 8): suất Xuất sắc làm tròn xuống; đồng điểm ở suất cuối xét điểm bộ tiêu chí, còn bằng thì Hội đồng thi đua quyết định; dưới 80 điểm ghi “Chưa đạt danh hiệu”. Tất cả là tham số cấu hình. Bảng xếp hạng thời gian thực tách “điểm tạm” và “điểm chính thức”, và LCĐ chỉ thấy toàn bảng sau khi chốt kỳ (Q15).

Một nhận xét về cân đối điểm (suy luận): mốc 80 điểm chỉ bằng 44% của 180 điểm tiêu chí, trong khi điểm thưởng có thể lên tới 168. Một LCĐ có nhiều giải thưởng có thể đạt Tiên tiến chủ yếu nhờ điểm thưởng. Đây là chính sách của Đoàn trường, hệ thống chỉ cần cho phép đổi mốc và trần.

Xuất báo cáo (đặc tả): bảng tổng hợp điểm từng điều kiện theo mẫu Excel hiện tại (giữ các cột “Điểm LCĐ chấm”, “Link minh chứng”, thêm cột điểm thẩm định và lý do), biên bản thẩm định PDF, danh sách xếp loại.

## 8. Quyết định tạm (giả định của Claude, chờ Đoàn trường xác nhận)

Để thiết kế không bị treo, mọi điểm chưa rõ và mọi lỗi trong file đều được chốt tạm ở đây, trừ phần điểm trừ (Q6). **Toàn bộ mục này là giả định của Claude, chưa phải quy định của Đoàn trường.** Mỗi quyết định đều là tham số cấu hình, nên khi Đoàn trường chốt khác thì chỉ đổi cấu hình, không sửa code. Các mục khác của tài liệu đã được sửa cho khớp với bảng này.

Hai nguyên tắc chung khi file tự mâu thuẫn:

- Khi cột “Điều kiện chấm điểm” và cột “Nguyên tắc chấm điểm” khác nhau, hệ thống theo **Nguyên tắc chấm điểm**, vì đó là cột cán bộ dùng để ra điểm.
- Khi một bậc điểm bỏ sót đúng giá trị biên, biên dưới được tính vào bậc cao hơn (ví dụ đúng 10% thuộc bậc “từ 10%”).

### 8.1. Quyết định ảnh hưởng thiết kế hệ thống

| # | Vấn đề | Quyết định tạm | Lý do |
| --- | --- | --- | --- |
| Q1 | Tổng điểm, số điều kiện | Bộ tiêu chí có **43 điều kiện, 180 điểm**. Hệ thống tự cộng tổng từ cấu hình, không nhập tay con số tổng. | Dòng tổng của file và phép cộng từng điều kiện đều ra 180; dòng tiêu đề “46 điều kiện, 167 điểm” có lẽ còn từ bản cũ. |
| Q2 | Trần điểm thưởng | Trần chung **168 điểm**, giữ như file. Mục Hội trại, BK SmartCampus có trần **10** (xem L7). | Đổi trần Hội trại từ 25 xuống 10 thì tổng trần các mục thưởng ra đúng 168, khớp với dòng “không quá 168”. |
| Q3 | Kỳ đánh giá | Năm 2026–2027 chỉ có **một kỳ: năm học**. Hoạt động được tính từ 01/9/2026 đến 31/7/2027; LCĐ nộp cuốn chiếu trong kỳ, hạn chót nộp hồ sơ 07/8/2027. Mô hình dữ liệu vẫn cho tạo kỳ học kỳ cho các năm sau. | Bộ tiêu chí viết cho cả năm, và Nội dung 3.2 chỉ công nhận lễ thắp nến từ 20 đến 27/7/2027. Chia học kỳ sẽ phải chia lại điểm từng điều kiện mà file không có cơ sở. |
| Q4 | Mốc “khuyến khích 01/11/2026 đến 10/6/2027” | Không bắt buộc; hệ thống chỉ hiện ghi chú. Khung ngày bắt buộc chỉ áp ở nơi file ghi “công nhận” (Nội dung 3.2). | File dùng chữ “khuyến khích”, không phải điều kiện. |
| Q5 | Phê duyệt kế hoạch | **Có**, làm trên hệ thống: phân hệ Đăng ký kế hoạch. LCĐ nộp kế hoạch trước khi tổ chức, Đoàn trường duyệt hoặc trả lại; kế hoạch đã duyệt tự gắn làm minh chứng cho điều kiện. Kế hoạch đã duyệt trước khi hệ thống chạy thì LCĐ tải lên kèm văn bản duyệt. | 19 điều kiện và 1 mục thưởng cần “kế hoạch đã được Đoàn trường phê duyệt”; duyệt trên hệ thống tránh tải lại và tránh làm kế hoạch sau khi đã tổ chức. |
| Q6 | Điểm trừ | **Không tự đặt.** Chỉ giữ mức có trong file: trừ 2 điểm/lần khi không triệu tập theo yêu cầu. Danh mục lỗi khác, mức trừ và cách trừ chờ Đoàn trường quy định. | Đặc tả nêu nộp trễ, vi phạm quy chế, vắng giao ban nhưng file không có mức trừ, nên không tự đặt thêm. |
| Q8 | Số suất Xuất sắc | Bằng 20% số đơn vị Tiên tiến, **làm tròn xuống** (7 đơn vị Tiên tiến thì 1 suất). | File ghi “không vượt quá 20%”, làm tròn lên sẽ vượt. |
| Q9 | Đồng điểm ở suất Xuất sắc cuối | Xét lần lượt: điểm bộ tiêu chí (không tính thưởng) cao hơn; nếu vẫn bằng, hệ thống đánh dấu “Hội đồng thi đua quyết định” và không tự vượt số suất. | Ưu tiên phần việc thường xuyên hơn thành tích riêng lẻ; quyết định cuối thuộc Hội đồng. |
| Q11 | LCĐ dưới 80 điểm | Ghi “Chưa đạt danh hiệu”. Không tự đặt thêm mức Khá hay Trung bình; nếu cần thì thêm bằng cấu hình. | File chỉ có hai danh hiệu. |
| Q12 | Phúc khảo | LCĐ được giải trình **mọi điều kiện bị chấm thấp hơn điểm tự chấm**, không đặt ngưỡng “chênh lệch lớn”. Hạn giải trình 5 ngày làm việc từ khi công bố điểm tạm; cán bộ thẩm định trả lời trong 5 ngày làm việc; mỗi điều kiện giải trình một lần; Quản trị Đoàn trường quyết định cuối. | Ngưỡng nào cũng dễ gây tranh cãi, và số điều kiện bị lệch thường không nhiều nên không làm quá tải. |
| Q13 | Tính trùng | Một hoạt động chỉ gắn cho **một** điều kiện trong bộ tiêu chí hoặc **một** mục thưởng loại tổ chức hoạt động (phối hợp tổ chức, đổi mới sáng tạo). Các mục thưởng ghi nhận kết quả (giấy khen, giải, SV5T, vào chung kết) và tỷ lệ điều động quân số được tính độc lập. Hệ thống cảnh báo khi một hoạt động bị gắn hai lần. | Tránh một việc được cộng hai lần, nhưng vẫn ghi nhận thành tích phát sinh từ hoạt động đó. |
| Q14 | Số đoàn viên làm mẫu số | Lấy từ Phần mềm Quản lý đoàn viên, **chốt tại ngày mở kỳ**, Đoàn trường nhập một lần và khóa cho cả kỳ. Dùng chung cho Nội dung 11.3, 18.1 và phân nhóm quy mô từ 1000 đoàn viên. | Một con số cố định để mọi LCĐ được so trên cùng một mốc. |
| Q15 | LCĐ xem điểm của đơn vị khác | Trong lúc chấm, LCĐ chỉ thấy điểm của mình. Khi công bố điểm tạm, LCĐ thấy thêm thứ hạng của mình. Bảng xếp hạng đầy đủ chỉ mở sau khi chốt kỳ. | Tránh so bì khi các LCĐ chưa được chấm xong cùng lúc. |

### 8.2. Quyết định cho từng điều kiện

| # | Điều kiện | Quyết định tạm | Lý do |
| --- | --- | --- | --- |
| C1 | 14.6 BK UNION HUB | Chấm theo **số hoạt động** có điểm danh trên BK UNION HUB: dưới 5 hoạt động 0 điểm; đúng 5 hoạt động 10 điểm; từ 6 hoạt động 15 điểm. Bỏ qua ghi chú về tỷ lệ. LCĐ không nộp ảnh; chỉ khai danh sách hoạt động (tên, ngày) để Đoàn trường đối chiếu với dữ liệu xuất từ BK UNION HUB. | Nguyên tắc chấm ghi rõ theo số hoạt động; dữ liệu đã nằm trên hệ thống thì ảnh là thừa. |
| C2 | 2.2 Chia sẻ bài | 100% số bài: 3 điểm; từ 70% đến dưới 100%: 2 điểm; dưới 70%: 0. Văn phòng Đoàn trường ghi từng bài triển khai và việc chia sẻ trong 48 giờ; LCĐ không kê khai. | Lấp khoảng 70% đến dưới 100% theo đúng ý hai mức của file; người triển khai bài là người kiểm được mốc 48 giờ. |
| C3 | 16.3 Bài bảo vệ nền tảng tư tưởng | “Đủ số lượng” là đủ **100% số bài được giao** trong sheet Phân công đăng bài; không đếm thêm theo tuần. | Lịch phân công cụ thể hơn câu “mỗi tuần ít nhất 01 bài” và là thứ Đoàn trường kiểm được. |
| C4 | 9.1 Hỗ trợ SV5T | 3 điểm khi có hoạt động thực tế, danh sách người tham gia và ít nhất một kết quả kiểm chứng được (xác nhận hoặc phản hồi của doanh nghiệp, danh sách SV5T được mời phỏng vấn hoặc thực tập, biên bản làm việc). 2 điểm khi chỉ có kế hoạch, thư ngỏ hoặc bài chia sẻ. | Biến mức định tính thành danh sách kiểm cụ thể cho cán bộ thẩm định. |
| C5 | 11.3 Tập huấn AI | Đạt khi số đoàn viên tham gia từ 20% số đoàn viên chốt ở Q14. | Dùng chung mẫu số. |

### 8.3. Sửa lỗi trong file

| # | Vị trí | Cách hệ thống chấm | Lý do |
| --- | --- | --- | --- |
| L1 | 1.1 | Từ 5 bài: 5 điểm; từ 2 đến 4 bài: 2 điểm; dưới 2 bài: 0. Giới hạn 1 bài/tuần vẫn áp dụng. | Theo Nguyên tắc chấm. |
| L2 | 7.1 | Có bài dự thi: 5 điểm; không có: 0. | “Đạt điều kiện: 0” là lỗi đánh máy. |
| L3 | 6.3 Mùa hè xanh | Giữ như file: đủ 100% được 12, vượt 100% được 10. | Có thể là chủ ý để LCĐ cử đúng chỉ tiêu; vẫn để cấu hình được. |
| L4 | 18.1 | Nhóm từ 1000 đoàn viên: từ 10%: 5; từ 5% đến dưới 10%: 3; từ 1% đến dưới 5%: 2; dưới 1%: 0. Nhóm dưới 1000: từ 20%: 5; từ 10% đến dưới 20%: 3; từ 5% đến dưới 10%: 2; dưới 5%: 0. | Nguyên tắc biên chung. |
| L5 | 18.3 | Từ 2 tiết mục: 5; 1 tiết mục: 2; không có: 0. Bỏ “/1000 đoàn viên”. | Các mức khác không chia theo quy mô. |
| L6 | 8.1 | Tự tổ chức nộp kế hoạch, báo cáo, link bài; tham gia theo điều động không cần minh chứng. | Giống mọi điều kiện kiểu K4 khác. |
| L7 | Thưởng Hội trại, BK SmartCampus | Trần 10 điểm, chỉ tính thành tích cao nhất. | Giải Nhất là 10; xem Q2. |
| L8 | Thưởng điều động quân số | Dưới 30%: 0 điểm. | Lấp mức còn thiếu. |
| L9 | Thưởng giấy khen | Tính cả giấy khen và bằng khen, cá nhân và tập thể cùng mức điểm. | Tên mục và nguyên tắc dùng lẫn hai từ. |
| L10 | Thưởng SV5T cấp ĐHĐN, Thành phố | Từ 1 đến 4 sinh viên: 7 điểm; không có sinh viên: 0. | Không có ai đạt thì không thể được thưởng. |

## 9. Điểm mâu thuẫn và mơ hồ trong file

Bảng này giữ lại để đối chiếu. Mỗi điểm đã có cách xử lý tạm ở mục 8; cột cuối là điều vẫn cần Đoàn trường xác nhận.

| # | Vị trí | Điều file đang ghi | Cần Đoàn trường chốt |
| --- | --- | --- | --- |
| 1 | Tiêu đề sheet Bộ tiêu chí | “46 điều kiện; 167 điểm”, nhưng đếm được 43 điều kiện, dòng tổng ghi 180 | Con số nào đúng; có điều kiện nào bị thiếu khỏi file không |
| 2 | Sheet Điểm thưởng | “Điểm thưởng không quá 168 điểm”, trong khi tổng trần các mục là 183 | Trần chung là bao nhiêu |
| 3 | Thưởng Hội trại, BK SmartCampus | Trần 25 nhưng chỉ tính thành tích cao nhất, giải Nhất là 10 | Trần thật là 10, hay được cộng nhiều cuộc thi |
| 4 | ND 1.1 | Điều kiện ghi “ít 03 bài”, nguyên tắc chấm là “đủ từ 05 bài: 5; từ 02 bài: 2” | Mốc đủ điểm là 3 hay 5 bài; 3 đến 4 bài được mấy điểm |
| 5 | ND 7.1 | “Có bài tham gia dự thi: 5 điểm; Đạt điều kiện: 0 điểm” | Có phải là “Không đạt: 0” |
| 6 | ND 6.3 Mùa hè xanh | Đủ 100% điều động được 12, vượt 100% chỉ được 10 | Có cố ý chấm vượt thấp hơn đủ không |
| 7 | ND 14.6 BK UNION HUB | Chấm theo số hoạt động (5: 10; trên 5: 15), nhưng ghi chú nói tính theo tỷ lệ % theo số đoàn viên; dưới 5 hoạt động không có mức | Chấm theo số lượng hay tỷ lệ; dưới 5 hoạt động được 0 phải không; LCĐ có cần nộp hình ảnh khi dữ liệu đã có trên hệ thống |
| 8 | ND 18.1 | “Trên 10%” và “từ 5% đến dưới 10%” bỏ sót đúng 10%; nhóm dưới 1000 bỏ sót đúng 20% | Biên bao gồm thế nào; số đoàn viên chốt ở ngày nào |
| 9 | ND 18.3 | “Không có tiết mục/1000 đoàn viên: 0 điểm” | Có quy đổi theo quy mô LCĐ không |
| 10 | ND 2.2 | “Đạt 70%: 2 điểm; dưới 70%: 0” | Từ 70% đến dưới 100% được 2 phải không; ai đo mốc 48 giờ |
| 11 | ND 8.1 | Tự tổ chức cần kế hoạch, báo cáo, nhưng cột minh chứng ghi “Không yêu cầu” | Tự tổ chức có phải nộp minh chứng không |
| 12 | ND 16.3 | “Mỗi tuần ít nhất 01 bài” và “đăng theo lịch phân công”; “đủ số lượng” chưa có con số | Đủ số lượng là bao nhiêu bài, theo tuần hay theo lịch |
| 13 | Kỳ đánh giá | Đặc tả có kỳ Học kỳ I, Học kỳ II, Năm học; file là bộ tiêu chí năm học, có mục chỉ diễn ra tháng 7/2027 (ND 3.2) | Điểm có chia theo học kỳ không; kỳ năm học kết thúc ngày nào; mốc “khuyến khích 01/11/2026 đến 10/6/2027” có bắt buộc không |
| 14 | Thưởng điều động quân số | Không có mức dưới 30%; trừ 2 điểm/lần; trùng với các ND chấm theo điều động trong bộ tiêu chí | Dưới 30% được 0; điểm trừ trừ vào thưởng hay tổng, có được âm không; một lần điều động có được tính ở cả hai nơi không |
| 15 | Thưởng giấy khen | Tiêu đề ghi “Giấy khen”, nguyên tắc ghi “bằng khen” với TW và Thành Đoàn | Tính cả giấy khen và bằng khen; cá nhân và tập thể cùng mức không |
| 16 | Thưởng SV5T cấp ĐHĐN, Thành phố | “Dưới 5 sinh viên: 7 điểm” | Không có sinh viên nào thì có được 7 không |
| 17 | Điểm trừ | Đặc tả nêu nộp trễ, vi phạm quy chế, vắng họp giao ban; file chỉ có trừ khi không triệu tập | Danh mục vi phạm và mức trừ |
| 18 | Xếp loại | Xuất sắc tối đa 20% số đơn vị Tiên tiến; chỉ có 2 danh hiệu | Cách làm tròn, xử lý đồng điểm, điều kiện tối thiểu; LCĐ dưới 80 điểm xếp loại gì |
| 19 | Phúc khảo | Đặc tả nói “chênh lệch lớn” giữa tự chấm và thẩm định | Ngưỡng chênh lệch (điểm hoặc %); thời hạn giải trình; ai quyết định cuối |
| 20 | ND 9.1 | “Có kết quả cụ thể: 3” và “chỉ triển khai trên giấy tờ hoặc share bài: 2” | Tiêu chí khách quan để phân biệt hai mức |
| 21 | Minh chứng dùng chung | File không nói một hoạt động có được tính cho nhiều điều kiện hay nhiều mục thưởng | Có cho tính trùng không |
| 22 | Phê duyệt kế hoạch | Nhiều mục cần “kế hoạch đã được Đoàn trường phê duyệt” | Việc phê duyệt kế hoạch có làm trên hệ thống này không |
| 23 | ND 11.3 | Yêu cầu tối thiểu 20% tổng số đoàn viên của LCĐ tham gia | Mẫu số lấy từ nguồn nào, chốt ngày nào (dùng chung với 18.1) |

### 5 điểm nên xin Đoàn trường xác nhận trước

1. Tổng điểm bộ tiêu chí là 167 hay 180, có 43 hay 46 điều kiện, và trần điểm thưởng chung là bao nhiêu (file ghi 168, các mục cộng lại 183)?
2. Kỳ đánh giá chia theo học kỳ hay chỉ chấm cả năm học, và kỳ năm học đóng ngày nào khi có hoạt động tháng 7/2027?
3. Danh mục điểm trừ và mức trừ là gì, trừ vào điểm thưởng hay tổng điểm, có được âm không?
4. Xếp loại Xuất sắc làm tròn số suất thế nào, xử lý đồng điểm thế nào, và LCĐ dưới 80 điểm xếp loại gì?
5. Một hoạt động có được dùng làm căn cứ cho nhiều điều kiện hoặc vừa ở bộ tiêu chí vừa ở điểm thưởng không?

## 10. Yêu cầu phi chức năng

- Bộ tiêu chí có phiên bản theo kỳ; tạo kỳ mới bằng cách sao chép bộ tiêu chí kỳ trước rồi sửa. Khi kỳ đã mở nhận hồ sơ, sửa cấu hình phải ghi nhật ký và tính lại điểm (suy luận).
- Nhập số liệu ngoài (Phần mềm QLĐV, BK UNION HUB, sổ điều động, sheet phân công đăng bài) bằng file Excel theo mẫu ở bản đầu; tích hợp tự động để sau, vì chưa biết các hệ thống này có API không (suy luận).
- Giới hạn dung lượng và định dạng file minh chứng; cho phép minh chứng dạng link (đặc tả nói link bài viết là minh chứng chính).
- Thông báo khi mở kỳ, khi bị trả bổ sung, khi sắp hết hạn, khi có điểm tạm (đặc tả, kênh thông báo là suy luận).
