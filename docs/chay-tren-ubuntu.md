# Chạy trên máy Ubuntu (UD_NEXUS)

Hướng dẫn cho giai đoạn chạy thử, thay phần dùng trang thử trong [đặc tả](dac-ta-cong-nghe.md). Máy này đang chạy dự án UD_NEXUS, nên hệ thống chấm điểm có thư mục, cổng và CSDL riêng.

```
Trình duyệt ── HTTPS ──> Nginx của máy ──> web (127.0.0.1:3100) ──> db (127.0.0.1:5433)
```

Cổng của web và CSDL chỉ mở trong máy. Người dùng chỉ vào được qua Nginx.

## 1. Kiểm tra máy

```bash
free -h && df -h /opt
docker --version && docker compose version
sudo ss -tlnp | grep -E ':(80|443|3100|5433) '
nginx -v
sudo certbot plugins | grep nginx   # có dòng "* nginx" là đủ
```

Cần còn ít nhất 2 GB RAM trống và 10 GB ổ đĩa (build cần nhiều hơn lúc chạy). Cổng 3100 và 5433 phải trống. Cổng 80, 443 do Nginx giữ thì đi tiếp; nếu chương trình khác giữ thì dừng lại xem trước, không tắt dịch vụ của UD_NEXUS.

Thiếu certbot hoặc plugin của nó thì cài, kể cả khi Nginx đang chạy. Thiếu Nginx thì chỉ cài khi cổng 80, 443 đang trống:

```bash
sudo apt update
sudo apt install -y certbot python3-certbot-nginx
sudo apt install -y nginx        # chỉ khi máy chưa có Nginx
```

## 2. Lấy mã và tạo mật khẩu

```bash
sudo mkdir /opt/lcd-scoring && sudo chown "$USER" /opt/lcd-scoring
git clone --branch develop https://github.com/cat1454/lcd-scoring.git /opt/lcd-scoring
cd /opt/lcd-scoring
(umask 077 && printf 'DB_PASSWORD=%s\nAUTH_SECRET=%s\n' "$(openssl rand -hex 16)" "$(openssl rand -base64 32)" > .env)
```

Chỉ tạo `.env` một lần. PostgreSQL nhận `DB_PASSWORD` ở lần chạy đầu tiên, đổi trong `.env` về sau thì ứng dụng không nối được CSDL.

## 3. Chạy

```bash
docker compose up -d --build --wait web
docker compose run --rm migrate npm run -s account:doan-truong -- doantruong
```

Lệnh đầu build image, chạy CSDL, tạo bảng rồi mới chạy web. Lệnh sau tạo tài khoản Đoàn trường duy nhất và in mật khẩu một lần, hãy lưu lại ngay.

Kiểm tra:

```bash
docker compose ps                                          # db và web: healthy
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3100/dang-nhap   # 200
sudo ss -tlnp | grep -E ':(3100|5433) '                    # chỉ có 127.0.0.1, không có 0.0.0.0
```

## 4. Mở ra ngoài bằng HTTPS

Cần tên miền phụ do trường cấp, có bản ghi A trỏ về IP công khai của máy. Thay `lcd.example.vn` bằng tên miền đó:

```bash
DOMAIN=lcd.example.vn
sed "s/lcd.example.vn/$DOMAIN/" deploy/nginx-lcd-scoring.conf | sudo tee /etc/nginx/sites-available/lcd-scoring > /dev/null
sudo ln -s /etc/nginx/sites-available/lcd-scoring /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx --redirect -d "$DOMAIN"
curl -I "https://$DOMAIN/dang-nhap"                        # HTTP 200
```

`nginx -t` báo lỗi thì không reload, để trang của UD_NEXUS không bị ảnh hưởng. Đứng từ máy khác, `nc -vz <IP của máy> 5433` phải không nối được.

Hệ thống chặn đăng nhập sai nhiều lần theo địa chỉ mạng mà Nginx ghi nhận. Nếu sau này đặt thêm Cloudflare hay proxy khác phía trước, phải cấu hình `real_ip` cho Nginx và chỉ khai đúng dải IP của proxy đó, nếu không mọi người bị tính chung một địa chỉ. Cần bỏ chặn ngay thì chạy `docker compose restart web`.

## 5. Sao lưu và khôi phục

```bash
bash scripts/backup.sh                          # tạo backups/lcd_<ngày>_<giờ>.dump
bash scripts/restore.sh backups/<tên file>.dump # khôi phục vào CSDL riêng lcd_restored
```

`restore.sh` không đụng CSDL đang chạy và in số dòng từng bảng của hai bên để so. Chỉ thử thì xem xong xóa đi:

```bash
docker compose exec db dropdb -U lcd lcd_restored
```

Khi CSDL đang chạy bị hỏng, thay bằng bản vừa khôi phục. CSDL cũ được giữ lại với tên `lcd_old`:

```bash
docker compose stop web
docker compose exec db psql -U lcd -d postgres -c 'alter database lcd rename to lcd_old'   # bỏ dòng này nếu lcd không còn
docker compose exec db psql -U lcd -d postgres -c 'alter database lcd_restored rename to lcd' \
  && docker compose up -d --wait web
```

Kiểm tra xong, không cần CSDL cũ nữa thì xóa bằng `docker compose exec db dropdb -U lcd lcd_old`; còn `lcd_old` thì lần thay sau sẽ báo lỗi đổi tên.

Bản sao lưu nằm cùng máy với CSDL thì mất máy là mất cả hai, nên chép thêm ra ngoài. File có dữ liệu tài khoản, chỉ để nơi Đoàn trường quản lý.

## 6. Cập nhật phiên bản

```bash
git log -1 --format=%h        # ghi lại mã phiên bản đang chạy
bash scripts/backup.sh \
  && git pull --ff-only \
  && docker compose build \
  && docker compose run --rm migrate \
  && docker compose up -d --wait web
```

Bước nào lỗi thì các bước sau không chạy. Lỗi trước bước cuối thì web bản cũ vẫn đang chạy, chưa bị thay. Xem lỗi của web bằng `docker compose logs web`.

Để quay lại phiên bản trước:

1. Lấy lại mã cũ và build: `git switch --detach <mã đã ghi> && docker compose build`.
2. Nếu bước cập nhật bảng đã chạy, kể cả khi báo lỗi, khôi phục bản vừa sao lưu và thay CSDL như mục 5. Dữ liệu nhập sau lúc sao lưu sẽ không còn trong bản này.
3. Nếu chưa tới bước cập nhật bảng: `docker compose up -d --wait web`.

Lần cập nhật sau, chạy `git switch develop` trước.

## Dừng

`docker compose down` dừng dịch vụ và giữ dữ liệu trong `data/`. Không xóa thư mục `data/`.
