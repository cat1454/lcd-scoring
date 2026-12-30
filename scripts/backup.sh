#!/usr/bin/env bash
# Sao lưu CSDL đang chạy vào backups/. Cách dùng: bash scripts/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

umask 077 # bản sao lưu có bản băm mật khẩu, chỉ chủ file được đọc
mkdir -p backups
# Tên có mã tiến trình, để hai lần sao lưu cùng giây không ghi đè lên nhau.
file="backups/lcd_$(date +%F_%H%M%S)_$$.dump"

# Ghi ra file tạm trước, để sao lưu hỏng giữa chừng không bị nhầm là bản dùng được.
trap 'rm -f "$file.partial"' EXIT
docker compose exec -T db pg_dump -U lcd -Fc lcd > "$file.partial"
mv "$file.partial" "$file"
echo "Đã sao lưu: $file"
