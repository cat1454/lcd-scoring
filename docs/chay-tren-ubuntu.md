# Chạy trên máy Ubuntu (UD_NEXUS)

Hướng dẫn cho giai đoạn chạy thử, thay phần dùng trang thử trong [đặc tả](dac-ta-cong-nghe.md). Máy này đang chạy dự án UD_NEXUS, nên hệ thống chấm điểm có thư mục, cổng và CSDL riêng.

```
Trình duyệt ── HTTPS ──> Cloudflare Tunnel ──> Nginx ──> web ──> db
```

Cổng của web và CSDL chỉ mở trong máy. Người dùng chỉ vào được qua Nginx, đứng sau Cloudflare Tunnel (cách A, đang dùng) hoặc mở thẳng ra Internet (cách B); xem mục 4.

Bản chạy thử hiện ở https://lcd.danangtoiiu.live, dùng cách A (cài ngày 30/12/2026).

## 1. Kiểm tra máy

```bash
free -h && df -h /opt
docker --version && docker compose version
sudo ss -tlnp | grep -E ':(80|443|3100|5433) '
nginx -v                            # hai dòng này chỉ cần cho cách B ở mục 4
sudo certbot plugins | grep nginx   # có dòng "* nginx" là đủ
```

Cần còn ít nhất 2 GB RAM trống và 10 GB ổ đĩa (build cần nhiều hơn lúc chạy). Cổng 3100 và 5433 phải trống. Các phần còn lại của mục này chỉ cần cho cách B: cổng 80, 443 do Nginx giữ thì đi tiếp; nếu chương trình khác giữ thì dừng lại xem trước, không tắt dịch vụ của UD_NEXUS.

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

### Cách A: Cloudflare Tunnel và Nginx

Dùng khi DNS của tên miền do Cloudflare quản lý. Máy không cần IP công khai, không mở cổng, không cần certbot. Nginx chạy trong Docker Compose theo `deploy/nginx-tunnel.conf`, không liên quan Nginx cài sẵn trên máy; nó chuyển `http://` sang `https://` và ghi đúng địa chỉ người dùng.

1. Trong trang Cloudflare Zero Trust, tạo một tunnel riêng cho hệ thống này, không dùng chung với UD_NEXUS. Thêm tên miền, trỏ về `http://nginx:80`.
2. Thêm vào `.env` mã của tunnel. Ai có mã này thì nhận được yêu cầu gửi tới tên miền, nên giữ kín như mật khẩu:

   ```
   COMPOSE_PROFILES=tunnel
   TUNNEL_TOKEN=<mã của tunnel>
   ```

3. Chạy `docker compose up -d --wait`, rồi mở `https://<tên miền>/dang-nhap`. Gõ `http://` phải tự chuyển sang `https://`. Không vào được thì xem `docker compose logs --tail=20 tunnel`.

Nếu tạo tunnel bằng lệnh `cloudflared` trên máy đã có `~/.cloudflared/config.yml`, phải thêm `--config` trỏ tới file khác. Không thì `route dns` gắn tên miền vào tunnel ghi trong file cũ.

### Cách B: Nginx của máy và certbot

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

### Địa chỉ người dùng

Hệ thống chặn đăng nhập sai nhiều lần theo địa chỉ cuối trong `X-Forwarded-For`; cả hai cách trên đều ghi đúng địa chỉ này. Riêng cách B, nếu đặt thêm Cloudflare hay proxy khác phía trước Nginx thì phải cấu hình `real_ip` cho Nginx và chỉ khai đúng dải IP của proxy đó, nếu không mọi người bị tính chung một địa chỉ. Cần bỏ chặn ngay thì chạy `docker compose restart web`.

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
  && docker compose up -d --wait
```

Dùng cách A ở mục 4 thì chạy thêm lệnh dưới, vì Nginx đang chạy không tự đọc lại `deploy/nginx-tunnel.conf` vừa đổi:

```bash
docker compose up -d --force-recreate --no-deps nginx
```

Mở `https://<tên miền>/dang-nhap` để chắc là web vẫn vào được từ ngoài.

Bước nào lỗi thì các bước sau không chạy. Lỗi trước bước cuối thì web bản cũ vẫn đang chạy, chưa bị thay. Xem lỗi của web bằng `docker compose logs web`.

Để quay lại phiên bản trước:

1. Lấy lại mã cũ và build: `git switch --detach <mã đã ghi> && docker compose build`.
2. Nếu bước cập nhật bảng đã chạy, kể cả khi báo lỗi, khôi phục bản vừa sao lưu và thay CSDL như mục 5. Dữ liệu nhập sau lúc sao lưu sẽ không còn trong bản này.
3. Nếu chưa tới bước cập nhật bảng: `docker compose up -d --wait`.
4. Dùng cách A thì tạo lại Nginx bằng lệnh ở trên. Bản cũ hơn 30/12/2026 chưa có Nginx và tunnel trong Compose thì bỏ qua; hai dịch vụ đang chạy vẫn dùng được.

Lần cập nhật sau, chạy `git switch develop` trước.

## Dừng

`docker compose down` dừng dịch vụ và giữ dữ liệu trong `data/`. Không xóa thư mục `data/`.
