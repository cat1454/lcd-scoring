# Đặc tả chọn công nghệ và phương án chi phí – Hệ thống chấm điểm Liên chi đoàn

> Bản sao toàn văn từ tài liệu gốc trên Claude, lấy ngày 25/12/2026. Khi bản gốc thay đổi, cập nhật lại file này.

25 thg 12, 2026 · @pipi

**Trạng thái: đã chốt ngày 25/12/2026.** Các quyết định dưới đây là chốt và đã ghi vào README của repo cat1454/lcd-scoring:

- Next.js (TypeScript) + Tailwind CSS + shadcn/ui; PostgreSQL qua Prisma; ExcelJS.
- Minh chứng nộp bằng link Google Drive: Đoàn trường tạo thư mục Drive và chia sẻ quyền cho từng LCĐ tải minh chứng lên; LCĐ dán link file hoặc thư mục theo từng điều kiện. File nằm trên Drive của Đoàn trường ngay từ đầu, ứng dụng chỉ lưu link, máy chủ không chứa file. Sau hạn nộp, Đoàn trường thu quyền sửa của LCĐ trên thư mục Drive để minh chứng giữ cố định.
- Tài khoản do Đoàn trường cấp, mỗi LCĐ một tài khoản, đăng nhập bằng tên đăng nhập và mật khẩu.
- Đoàn trường phản hồi hồ sơ, LCĐ sửa và nộp lại.
- Nhập bộ tiêu chí từ Excel, xuất bảng điểm ra Excel, lưu lịch sử bộ tiêu chí, điểm và xếp loại theo năm.
- Giai đoạn đầu tự chạy trên máy Ubuntu của UD\_NEXUS (IP công khai) bằng Docker Compose gồm ứng dụng và PostgreSQL, qua tên miền phụ do trường cấp.
- Tài khoản các dịch vụ tạo bằng email chung của Đoàn trường.
- Ưu tiên trước mắt: chạy được và chấm được.

Vì file nằm trên Drive, ứng dụng web chủ yếu để truy vết: ghi lại LCĐ nào nộp link nào cho điều kiện nào và lúc nào, điểm tự chấm và điểm chấm, phản hồi của cán bộ và các lần nộp lại, kèm nhật ký mọi thay đổi (ai, lúc nào, giá trị cũ, mới).

## Tóm tắt

Đề xuất làm một ứng dụng Next.js (TypeScript) với PostgreSQL, minh chứng nộp bằng link Google Drive của Đoàn trường; nếu lên cloud thì chạy trên gói miễn phí Vercel + Neon, chi phí 0 đồng/năm. Tài khoản do Đoàn trường cấp, mỗi LCĐ một tài khoản, nên dùng tên đăng nhập và mật khẩu, không cần đăng nhập Google.

| Phương án | Mỗi tháng | Mỗi năm |
| --- | --- | --- |
| A. Gói miễn phí (đề xuất) | 0 đ | 0 đ |
| B. VPS tại Việt Nam | 270.000–360.000 đ | 3.240.000–4.320.000 đ |
| C. Cloud quản lý trả phí (Render) | $13 ≈ 338.000 đ | $156 ≈ 4.056.000 đ |

Giai đoạn xây dựng và thí điểm chạy tạm trên máy Ubuntu có IP công khai của nhóm (dự án UD\_NEXUS), 0 đ.

Tên miền: trường cấp tên miền phụ nên 0 đ. Tài khoản các dịch vụ tạo bằng email chung của Đoàn trường. Ưu tiên trước mắt: chạy được và chấm được.

## Bối cảnh và giả định

Hệ thống nhỏ, dùng theo mùa: khoảng 9 tài khoản LCĐ và vài cán bộ Đoàn trường, mỗi năm một kỳ chấm. Vì vậy công nghệ chọn theo hướng một mã nguồn, ít dịch vụ, ít việc vận hành.

| Hạng mục | Giả định dùng để tính | Nguồn |
| --- | --- | --- |
| Người dùng | 9 tài khoản LCĐ + 3–5 cán bộ Đoàn trường, dưới 20 người dùng đồng thời | Yêu cầu dự án |
| Chu kỳ | 1 kỳ chấm/năm; ngoài kỳ hầu như không ai vào | Yêu cầu dự án |
| Minh chứng | PDF, ảnh, kế hoạch; ước 1–3 GB mỗi năm, lưu nhiều năm | Ước tính, cần Đoàn trường xác nhận |
| Excel | Nhập bộ tiêu chí, xuất bảng điểm theo mẫu hiện tại | Yêu cầu dự án |
| Tương tác | Đơn giản: LCĐ nộp, Đoàn trường chấm và ghi phản hồi, LCĐ bổ sung và nộp lại, Đoàn trường duyệt, khóa; không chat, không thông báo thời gian thực | Yêu cầu của nhóm |
| Nhóm làm | 3 sinh viên, khoảng 12 tuần | Kế hoạch nhóm |
| Đăng nhập | Đoàn trường cấp tài khoản, mỗi LCĐ một tài khoản; không tự đăng ký | Yêu cầu dự án |

Giá trong tài liệu kiểm tra ngày 25/12/2026. Giá USD quy đổi theo 1 USD ≈ 26.000 đồng và 1 EUR ≈ 30.000 đồng, chỉ để tham khảo.

## Tiêu chí lựa chọn

Mỗi lựa chọn được chấm theo năm tiêu chí, xếp theo mức quan trọng với nhóm 3 người trong 12 tuần.

1. **Ít mã, ít dịch vụ:** một ngôn ngữ, một kho mã, càng ít thứ phải tự vận hành càng tốt.
2. **Giao diện đẹp nhanh:** có sẵn bộ thành phần giao diện sạch, nhất quán, dễ làm đáp ứng điện thoại.
3. **Đủ cho nghiệp vụ:** tài khoản do Đoàn trường cấp, phân quyền 2 cấp, phản hồi hồ sơ và nộp lại, tải minh chứng, nhập/xuất Excel, lưu lịch sử theo năm.
4. **Chi phí gần 0:** quy mô dưới 20 người dùng không nên tốn tiền máy chủ lớn.
5. **Dễ bàn giao:** người tiếp quản (khóa sau, Đoàn trường) đọc hiểu và chuyển nơi chạy được.

## So sánh theo từng lớp

Ở mỗi lớp, lựa chọn đề xuất là cái ít việc nhất mà vẫn đủ nghiệp vụ. Kế hoạch nhóm trước đây tạm ghi React + NestJS; bảng dưới cho thấy vì sao gộp về một khung full-stack sẽ nhẹ hơn.

| Lớp | Đề xuất | Phương án khác đã cân nhắc | Lý do chọn |
| --- | --- | --- | --- |
| Khung ứng dụng | Next.js (TypeScript), giao diện và API chung một dự án | React + NestJS (2 dự án); Laravel; Django | Một kho mã, một lần triển khai; với luồng một chiều, API routes và server actions là đủ, không cần tầng backend riêng như NestJS. Chọn Laravel hoặc Django chỉ khi cả nhóm đã thạo PHP hoặc Python |
| Giao diện | Tailwind CSS + shadcn/ui, biểu tượng lucide | Ant Design; MUI; Bootstrap | shadcn/ui cho giao diện sạch, hiện đại, dễ chỉnh màu Đoàn; mã thành phần nằm trong dự án nên không bị khóa vào thư viện. Ant Design đầy đủ bảng biểu nhưng nhìn nặng và khó chỉnh |
| Cơ sở dữ liệu | PostgreSQL | MySQL; MongoDB | Dữ liệu dạng bảng có quan hệ chặt (kỳ, tiêu chí, LCĐ, điểm); PostgreSQL có gói miễn phí tốt và chạy được ở mọi nơi |
| Truy cập dữ liệu | Prisma | Drizzle; TypeORM | Khai báo lược đồ dễ đọc, migration rõ ràng, hợp người mới |
| Lưu minh chứng | Link Google Drive: Đoàn trường tạo thư mục, chia sẻ quyền cho từng LCĐ tải lên; ứng dụng chỉ lưu link theo từng điều kiện | Lưu file trong CSDL; kho S3 (MinIO, Cloudflare R2) | Máy chủ không phải chứa file, LCĐ đã quen dùng Drive, minh chứng nằm sẵn trên Drive của Đoàn trường để lưu trữ lâu dài; Đoàn trường giữ quyền thư mục và chia sẻ |
| Đăng nhập | Tên đăng nhập và mật khẩu do Đoàn trường tạo, mỗi LCĐ một tài khoản (Auth.js Credentials, mật khẩu băm bằng bcrypt); Đoàn trường đặt lại mật khẩu khi cần | Đăng nhập Google; Keycloak | Tài khoản LCĐ dùng chung cho BCH và chuyển giao qua các nhiệm kỳ, nên gắn với một email Google cá nhân là không hợp. Không cần đăng nhập Google hay tự đăng ký; không cần chức năng quên mật khẩu qua email vì Đoàn trường đặt lại trực tiếp |
| Phân quyền | 2 vai trò trong CSDL: Đoàn trường, LCĐ; kiểm tra ở phía máy chủ | Thư viện phân quyền riêng | Chỉ 2 cấp nên viết tay gọn và dễ kiểm thử; mỗi tài khoản LCĐ chỉ thấy hồ sơ của LCĐ mình |
| Excel | ExcelJS (đọc bộ tiêu chí, xuất bảng điểm theo mẫu có định dạng) | SheetJS bản cộng đồng | ExcelJS ghi được định dạng ô, gộp ô, độ rộng cột để giống mẫu hiện tại |
| Triển khai | Docker image một dịch vụ; Vercel khi chạy miễn phí | Kubernetes; nhiều container | Cùng một mã chạy được trên Vercel, VPS hoặc máy chủ của trường |
| Sao lưu | Bản sao CSDL hằng ngày chép ra ngoài máy (Drive của Đoàn trường) | Sao lưu tay | Dữ liệu lịch sử nhiều năm là tài sản chính của hệ thống |

## Stack đề xuất và kiến trúc

Đề xuất một ứng dụng Next.js duy nhất, nối với một CSDL PostgreSQL; minh chứng nằm trên Drive của Đoàn trường, ứng dụng chỉ lưu link. Cả nhóm 3 người cùng viết TypeScript trong một kho mã.

- **Ứng dụng:** Next.js + TypeScript, giao diện Tailwind CSS + shadcn/ui.
- **Dữ liệu:** PostgreSQL qua Prisma.
- **Minh chứng:** link Google Drive trên thư mục do Đoàn trường tạo và chia sẻ cho LCĐ; ứng dụng chỉ lưu link.
- **Đăng nhập:** tên đăng nhập và mật khẩu do Đoàn trường cấp, mỗi LCĐ một tài khoản; không cần đăng nhập Google.
- **Phản hồi hồ sơ:** Đoàn trường ghi nhận xét theo từng tiêu chí, hồ sơ chuyển sang Cần bổ sung, LCĐ sửa và nộp lại; mọi lần nộp được lưu lại.
- **Excel:** ExcelJS cho nhập bộ tiêu chí và xuất bảng điểm theo mẫu.
- **Đóng gói:** một Docker image, chạy được trên Vercel, VPS hoặc máy chủ của trường.

*Kiến trúc tổng quát* (vẽ lại bằng Mermaid theo quyết định nộp minh chứng bằng link Drive)

```mermaid
flowchart LR
  B[Trình duyệt] -->|giao diện, API| A[Ứng dụng Next.js]
  A --> D[(PostgreSQL)]
  B -->|LCĐ tải minh chứng lên| G[(Thư mục Drive của Đoàn trường)]
  B -->|dán link theo điều kiện| A
  D -.->|sao lưu hằng ngày ra ngoài máy| G
```

Trình duyệt chỉ nói chuyện với ứng dụng. Minh chứng không đi qua máy chủ: LCĐ tải file lên thư mục Drive của Đoàn trường rồi dán link vào ứng dụng. CSDL được sao lưu hằng ngày ra ngoài máy.

## Ba phương án chi phí

Cả ba phương án chạy cùng một mã nguồn; khác nhau ở nơi chạy, người lo vận hành và tiền trả hằng năm, từ 0 đồng đến khoảng 4,3 triệu đồng.

| Phương án | Thành phần và giá niêm yết | Mỗi tháng | Mỗi năm | Đánh đổi chính |
| --- | --- | --- | --- | --- |
| A. Gói miễn phí | Vercel Hobby $0 (100 GB truyền tải, 4 giờ CPU/tháng); Neon Free $0 (1 GB CSDL, 100 giờ tính toán/tháng, không tạm dừng dự án khi lâu không dùng); Cloudflare R2 $0 cho 10 GB đầu, vượt thì $0,0185/GB/tháng | 0 đ | 0 đ (thêm 450.000 đ nếu mua tên miền .com) | Không tốn tiền, không phải quản trị máy chủ. Dữ liệu nằm ở 3 nhà cung cấp nước ngoài; tài khoản cần đứng tên email của Đoàn trường để bàn giao |
| B. VPS tại Việt Nam | Viethosting KVM VPS 01: 2 vCPU, 2 GB RAM, 30 GB SSD, 360.000 đ/tháng, giảm 25% khi trả 12 tháng; chạy app, PostgreSQL và file trên cùng máy; sao lưu lên R2 gói miễn phí | 270.000–360.000 đ | 3.240.000 đ (trả trước 12 tháng) đến 4.320.000 đ | Dữ liệu ở Việt Nam, có thể xuất hóa đơn cho trường. Nhóm phải tự cài Docker, chứng chỉ HTTPS, sao lưu và cập nhật bảo mật |
| C. Cloud quản lý trả phí | Render: dịch vụ web 0,5 CPU/512 MB $7/tháng + PostgreSQL $6/tháng; file trên R2 gói miễn phí | $13 (≈ 338.000 đ) | $156 (≈ 4.056.000 đ) | Không quản trị máy chủ, không giới hạn của gói miễn phí. Thanh toán bằng thẻ quốc tế, giá USD |

**Chạy tạm trên máy Ubuntu sẵn có (0 đ):** máy của dự án UD\_NEXUS có IP công khai, dùng cho giai đoạn xây dựng và thí điểm. Chạy bằng Docker Compose gồm ứng dụng và PostgreSQL (minh chứng nằm trên Drive của Đoàn trường), đặt reverse proxy (Caddy hoặc Nginx) phía trước để có HTTPS qua một tên miền trỏ về IP máy. Cần tách thư mục, cổng và cơ sở dữ liệu riêng với UD\_NEXUS, và sao lưu ra ngoài hằng ngày. Đến mùa chấm chính thức, mang nguyên bộ Docker sang phương án A, B, C hoặc máy chủ của trường.

Các cách rẻ hơn hoặc khác đã loại: Supabase Free tạm dừng dự án sau 7 ngày không dùng, không hợp với hệ thống mỗi năm dùng một mùa; Supabase Pro từ $25/tháng; Hetzner hiện ghi mọi gói máy chủ là tạm hết hàng và gói ở Singapore từ €7,99/tháng; BizFly Cloud VPS 4 GB RAM, 40 GB SSD giá 240.000 đ/tháng chưa VAT nhưng trang không ghi số vCPU. Tên miền: dùng tên miền phụ của trường thì 0 đ; tự mua thì .com 450.000 đ/năm, .edu.vn 400.000 đ năm đầu và 236.000 đ các năm sau.

Nguồn giá (đã mở trang, ngày 25/12/2026): [Vercel](https://vercel.com/pricing) · [Neon](https://neon.com/pricing) · [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) · [Supabase](https://supabase.com/pricing) · [Viethosting](https://www.viethosting.com/cloud-vps.html) · [BizFly Cloud](https://bizflycloud.vn/en/cloud-vps) · [Render](https://render.com/pricing) · [Hetzner](https://www.hetzner.com/cloud/regular-performance) · [Sapo tên miền](https://sapo.vn/bang-gia-dang-ky-ten-mien.html). Giá USD và EUR quy đổi gần đúng; Viethosting không ghi rõ đã gồm VAT hay chưa.

## Khuyến nghị chi phí

Chọn phương án A (gói miễn phí) cho giai đoạn xây dựng và năm vận hành đầu, chi phí 0 đồng.

Trước đó, trong lúc xây dựng và thí điểm với 2–3 LCĐ, nhóm chạy tạm trên máy Ubuntu sẵn có của mình.

- **Vừa quy mô:** dưới 20 người dùng, mỗi năm một kỳ chấm, nằm xa dưới giới hạn 100 GB truyền tải của Vercel và 1 GB CSDL của Neon.
- **Không ngủ quên:** Neon không tạm dừng dự án miễn phí khi lâu không dùng, nên mùa chấm năm sau vẫn vào được ngay.
- **Nhóm tập trung vào sản phẩm:** không tốn thời gian cài đặt, vá lỗi và sao lưu máy chủ trong 12 tuần.
- **Không bị khóa:** mã đóng gói bằng Docker và minh chứng nằm trên Drive, nên chuyển sang phương án B, C hoặc máy chủ của trường chỉ cần đổi cấu hình.

Chuyển sang phương án B (khoảng 3,24 triệu đồng/năm) khi Đoàn trường yêu cầu dữ liệu đặt tại Việt Nam, cần hóa đơn để thanh toán, hoặc minh chứng vượt 10 GB. Nếu trường có sẵn máy chủ và tên miền phụ, đó là lựa chọn tốt nhất vì vừa 0 đồng vừa thuộc về trường.

## Rủi ro và điều cần hỏi Đoàn trường

Hai câu đã chốt ngày 25/12; hai câu còn lại có thể đổi phương án chi phí khi chạy chính thức.

- [ ] Đã chốt: trường cấp tên miền phụ. Trường có cấp cả máy chủ cho giai đoạn chính thức không thì chưa rõ.
- [ ] Mỗi năm minh chứng khoảng bao nhiêu GB, và cần giữ bao nhiêu năm?
- [ ] Có quy định dữ liệu phải đặt tại Việt Nam, hay phải có hóa đơn khi trả tiền không?
- [ ] Đã chốt: mọi tài khoản dịch vụ tạo bằng email chung của Đoàn trường.

Rủi ro kỹ thuật cần kiểm tra sớm:

- **Điều khoản Vercel Hobby:** trang giá không nói rõ gói Hobby có giới hạn mục đích sử dụng hay không; cần đọc điều khoản trước khi đưa vào dùng chính thức.
- **Kích hoạt R2:** không còn cần, vì minh chứng nộp bằng link Drive thay cho kho file.
- **CSDL ngủ:** Neon tắt tính toán sau 5 phút không dùng, lần truy cập sau sẽ chậm hơn một chút.
- **Giá thay đổi:** R2 tăng giá lưu trữ từ $0,015 lên $0,0185/GB/tháng từ 2027; Hetzner đang hết hàng. Nên kiểm tra lại giá trước khi trình phương án.
- **Mật khẩu tài khoản LCĐ:** tài khoản dùng chung qua các nhiệm kỳ, nên Đoàn trường cần đặt lại mật khẩu mỗi khi BCH LCĐ thay đổi.

## Kế hoạch chạy thử trên máy Ubuntu

Mục tiêu: kiểm tra máy UD\_NEXUS chạy được PostgreSQL và một trang thử, tách riêng khỏi UD\_NEXUS, có HTTPS qua tên miền. Khi có mã ứng dụng, thay trang thử bằng ứng dụng thật.

### Bước 1. Kiểm tra máy

```bash
lsb_release -a          # phiên bản Ubuntu
nproc && free -h && df -h   # CPU, RAM, ổ đĩa còn trống
docker --version && docker compose version
sudo ss -tlnp | grep -E ':80 |:443 |:5432 |:9000 '   # cổng UD_NEXUS đang dùng
sudo ufw status         # tường lửa
```

Đạt khi: còn ít nhất 1 GB RAM trống và 10 GB ổ đĩa, Docker Compose chạy được, biết cổng 80/443 đang do Nginx của UD\_NEXUS giữ hay còn trống.

### Bước 2. Tạo thư mục và bộ Docker riêng

```bash
sudo mkdir -p /opt/lcd-scoring && sudo chown $USER /opt/lcd-scoring
cd /opt/lcd-scoring
echo "DB_PASSWORD=$(openssl rand -hex 16)" > .env
chmod 600 .env
```

Tạo file `docker-compose.yml`. Mọi cổng chỉ mở trong máy (127.0.0.1) và dùng số khác UD\_NEXUS:

```yaml
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_DB: lcd
      POSTGRES_USER: lcd
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - ./data/postgres:/var/lib/postgresql/data
    ports:
      - "127.0.0.1:5433:5432"
  web:
    image: traefik/whoami
    restart: unless-stopped
    ports:
      - "127.0.0.1:3100:80"
```

### Bước 3. Chạy và kiểm tra trong máy

```bash
docker compose up -d
docker compose ps                                   # cả 2 dịch vụ ở trạng thái running
docker compose exec db psql -U lcd -d lcd -c "select version();"
curl -s http://127.0.0.1:3100                       # trang thử trả về thông tin máy
docker stats --no-stream                            # xem RAM mỗi dịch vụ dùng
```

### Bước 4. Mở ra ngoài qua HTTPS

Cần một tên miền (hoặc tên miền phụ) trỏ bản ghi A về IP công khai của máy. Nếu Nginx của UD\_NEXUS đang giữ cổng 80/443, thêm một khối cấu hình riêng vào `/etc/nginx/sites-available/lcd-scoring`:

```nginx
server {
    server_name lcd.ten-mien-cua-nhom.vn;
    client_max_body_size 50m;
    location / {
        proxy_pass http://127.0.0.1:3100;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/lcd-scoring /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d lcd.ten-mien-cua-nhom.vn
curl -I https://lcd.ten-mien-cua-nhom.vn            # in ra HTTP/2 200
```

Thay `lcd.ten-mien-cua-nhom.vn` bằng tên miền thật. Nếu cổng 80/443 còn trống thì có thể dùng Caddy thay Nginx, Caddy tự lấy chứng chỉ HTTPS.

### Bước 5. Thử sao lưu và khôi phục

```bash
mkdir -p /opt/lcd-scoring/backups
docker compose exec -T db pg_dump -U lcd lcd | gzip > backups/lcd_$(date +%F).sql.gz
ls -lh backups/
gunzip -c backups/lcd_$(date +%F).sql.gz | docker compose exec -T db psql -U lcd -d lcd > /dev/null && echo "khôi phục được"
```

Sau khi chạy thử xong, `docker compose down` dừng các dịch vụ nhưng giữ dữ liệu trong thư mục `data/`. Sao lưu chính thức nên chép thêm ra ngoài máy, ví dụ lên Google Drive của Đoàn trường.
