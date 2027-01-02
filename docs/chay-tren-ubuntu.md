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
bash scripts/backup.sh                          # tạo backups/lcd_<ngày>_<giờ>_<số>.dump
bash scripts/restore.sh backups/<tên file>.dump # khôi phục vào CSDL riêng lcd_restored
```

`restore.sh` không đụng CSDL đang chạy và in số dòng từng bảng của hai bên để so. Chỉ thử thì xem xong xóa đi:

```bash
docker compose exec db dropdb -U lcd lcd_restored
```

Khi CSDL đang chạy bị hỏng, thay bằng bản vừa khôi phục. CSDL cũ được giữ lại với tên `lcd_old`. Dòng đầu chặn tự động cập nhật trong lúc thao tác, xem mục 6:

```bash
exec 9> .git/auto-update.lock && flock 9
docker compose stop web
docker compose exec db psql -U lcd -d postgres -c 'alter database lcd rename to lcd_old'   # bỏ dòng này nếu lcd không còn
docker compose exec db psql -U lcd -d postgres -c 'alter database lcd_restored rename to lcd' \
  && docker compose up -d --wait web
```

Kiểm tra xong, không cần CSDL cũ nữa thì xóa bằng `docker compose exec db dropdb -U lcd lcd_old`; còn `lcd_old` thì lần thay sau sẽ báo lỗi đổi tên.

Bật lịch ở mục 6 thì máy tự sao lưu lúc 2 giờ 2 phút mỗi đêm và xóa bản quá 30 ngày.

Bản sao lưu nằm cùng máy với CSDL thì mất máy là mất cả hai, nên chép thêm ra ngoài. File có dữ liệu tài khoản, chỉ để nơi Đoàn trường quản lý.

## 6. Cập nhật phiên bản

### Tự động

Cứ 5 phút, `scripts/auto-update.sh` xem `develop` có bản mới không. Có bản mới và CI đã xanh thì script build, sao lưu, cập nhật bảng rồi chạy bản mới. Cần có `jq` (`sudo apt install -y jq`). Bật một lần, bằng tài khoản dùng được Docker:

```bash
(crontab -l 2>/dev/null; cat /opt/lcd-scoring/deploy/cron-lcd-scoring) | crontab -
crontab -l                                             # mỗi lịch chỉ xuất hiện một lần
journalctl -t lcd-cap-nhat -t lcd-sao-luu --since today
```

- Nhật ký có dòng "LỖI ở bước" thì bản đó không được tự chạy lại. Sửa nguyên nhân rồi chạy `bash scripts/auto-update.sh --retry`, hoặc merge bản sửa vào `develop`.
- Mất điện hay khởi động lại máy giữa lúc cập nhật thì lượt sau tự làm lại từ đầu.
- Quay lui bằng `git switch --detach` như bên dưới thì máy ngừng tự cập nhật. Khi `develop` đã có bản sửa, chạy `git switch develop` để bật lại.
- Tắt hẳn thì chạy `crontab -e` rồi xóa hai lịch này.

### Bằng tay

Trước khi cập nhật, quay lui hay thay CSDL bằng tay, chạy lệnh dưới để máy không tự cập nhật xen vào. Khóa giữ tới khi đóng cửa sổ lệnh đó, nên làm hết các bước trong cùng một cửa sổ rồi đóng lại:

```bash
exec 9> .git/auto-update.lock && flock 9     # chờ lượt cập nhật đang chạy xong, rồi giữ khóa
```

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
docker compose up -d --force-recreate --no-deps --wait nginx
```

Mở `https://<tên miền>/dang-nhap` để chắc là web vẫn vào được từ ngoài.

Bước nào lỗi thì các bước sau không chạy. Lỗi trước bước cuối thì web bản cũ vẫn đang chạy, chưa bị thay. Xem lỗi của web bằng `docker compose logs web`.

Để quay lại phiên bản trước:

1. Lấy lại mã cũ và build: `git switch --detach <mã đã ghi> && docker compose build`. Bản do máy tự cập nhật thì mã cũ nằm ở dòng "Bắt đầu cập nhật từ" trong `journalctl -t lcd-cap-nhat`.
2. Nếu bước cập nhật bảng đã chạy, kể cả khi báo lỗi, khôi phục bản vừa sao lưu và thay CSDL như mục 5. Dữ liệu nhập sau lúc sao lưu sẽ không còn trong bản này.
3. Nếu chưa tới bước cập nhật bảng: `docker compose up -d --wait`.
4. Dùng cách A thì tạo lại Nginx bằng lệnh ở trên. Bản cũ hơn 30/12/2026 chưa có Nginx và tunnel trong Compose thì bỏ qua; hai dịch vụ đang chạy vẫn dùng được.

Lần cập nhật sau, chạy `git switch develop` trước.

## 7. Chuyển dữ liệu từ PostgreSQL 16 sang 18

Chỉ cần cho máy đã có dữ liệu của bản 16 trong `data/postgres`. Bản 18 để dữ liệu ở `data/postgres-18` và không tự đọc dữ liệu cũ; cập nhật mà bỏ qua mục này thì web chạy trên CSDL trống. Web ngừng vài phút trong lúc chuyển.

Làm hết trong cùng một cửa sổ lệnh. **Chạy bước 1 trước khi merge bản dùng PostgreSQL 18 vào `develop`**, để máy không tự cập nhật xen vào.

1. Giữ khóa và xem phiên bản đang chạy:

   ```bash
   cd /opt/lcd-scoring
   exec 9> .git/auto-update.lock && flock 9
   git log -1 --format=%h                                  # ghi lại để quay lui
   docker compose exec -T db postgres --version            # phải là 16
   ```

2. Merge, chờ CI trên `develop` xanh rồi lấy mã và build. Web vẫn đang chạy:

   ```bash
   git pull --ff-only && docker compose build
   ```

3. Dừng web để không ai ghi thêm, sao lưu, rồi khôi phục vào bản 18. Bước nào lỗi thì các bước sau không chạy:

   ```bash
   docker compose stop web \
     && bash scripts/backup.sh \
     && file=$(ls -t backups/*.dump | head -1) \
     && docker compose up -d --wait db \
     && docker compose exec -T db pg_restore -U lcd -d lcd --exit-on-error --single-transaction < "$file" \
     && docker compose run --rm migrate \
     && docker compose up -d --wait
   ```

4. Kiểm tra: `docker compose exec -T db postgres --version` phải là 18, rồi đăng nhập thử trên web. Dùng cách A ở mục 4 thì tạo lại Nginx như mục 6.

Dữ liệu bản 16 vẫn nguyên trong `data/postgres`. Chỉ xóa khi đã dùng bản 18 ổn định và có bản sao lưu để ngoài máy.

Để quay lui về bản 16, dùng mã đã ghi ở bước 1. Dữ liệu nhập sau khi chuyển sẽ không còn:

```bash
git switch --detach <mã đã ghi> && docker compose build && docker compose up -d --wait
```

## 8. Giám sát

Ba việc dưới đây để biết ngay khi hệ thống có vấn đề, không phải chờ LCĐ báo.

**Đường kiểm tra sức khỏe.** `https://<tên miền>/api/health` trả `200 {"status":"ok"}` khi web đọc được CSDL, `503 {"status":"db_unavailable"}` khi không; không cần đăng nhập. Healthcheck của Docker cho `web` dùng đường này, nên `docker compose ps` báo `unhealthy` khi CSDL hỏng.

**Theo dõi từ bên ngoài.** Máy tắt hay mất mạng thì chính máy không báo được, nên cần một dịch vụ bên ngoài gọi `/api/health` 5 phút một lần và báo khi lỗi. Chọn một trong các dịch vụ có gói miễn phí: UptimeRobot, Better Stack, hoặc Health Check của Cloudflare (dùng cách A ở mục 4). Kiểu kiểm tra HTTP(S), báo khi mã trả về khác 200, gửi tới email hoặc Telegram của người trực.

**Báo lỗi cập nhật và sao lưu.** Thêm `ALERT_URL` vào `.env` thì `auto-update.sh` (khi gặp "LỖI ở bước") và lịch sao lưu đêm (khi `backup.sh` lỗi) gửi một tin qua `scripts/notify.sh`. Với Telegram:

1. Nhắn `@BotFather` để tạo bot, lấy mã bot.
2. Thêm bot vào nhóm của người trực, nhắn một tin trong nhóm, mở `https://api.telegram.org/bot<mã bot>/getUpdates` để lấy `chat.id` của nhóm.
3. Thêm vào `.env`: `ALERT_URL=https://api.telegram.org/bot<mã bot>/sendMessage?chat_id=<chat.id>`. Giữ kín dòng này như mật khẩu.
4. Thử: `bash scripts/notify.sh "Thử cảnh báo"`, nhóm phải nhận được tin.

Dịch vụ khác nhận POST dạng form có trường `text` cũng dùng được. Không có `ALERT_URL` thì lỗi chỉ nằm trong nhật ký.

**Nhật ký.** Lỗi của web nằm trong `docker compose logs --tail=200 web`; mỗi dịch vụ giữ tối đa 5 file 10 MB nên không làm đầy ổ đĩa. Lỗi hiện trên trang đều có "Mã lỗi": tìm mã đó bằng `docker compose logs web | grep <mã>`. Nhật ký cập nhật và sao lưu: `journalctl -t lcd-cap-nhat -t lcd-sao-luu --since today`.

## Dừng

`docker compose down` dừng dịch vụ và giữ dữ liệu trong `data/`. Đang bật tự động cập nhật thì tắt lịch trước, nếu không lần cập nhật sau sẽ báo lỗi vì CSDL đang tắt. Không xóa thư mục `data/`.
