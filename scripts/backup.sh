#!/usr/bin/env bash
# Sao lưu CSDL đang chạy vào backups/, rồi chép ra ngoài máy nếu .env có OFFSITE_REMOTE.
# Cách dùng: bash scripts/backup.sh [--local-only]
#   --local-only  chỉ sao lưu trong máy; auto-update.sh dùng, để Drive trục trặc không chặn việc cập nhật.
set -euo pipefail
cd "$(dirname "$0")/.."

readonly KEEP_DAYS=30

# Đọc một biến: biến môi trường trước, rồi dòng cuối cùng trong .env; bỏ dấu nháy bao ngoài.
env_value() {
  local value="${!1:-}"
  if [[ -z "$value" && -f .env ]]; then
    value="$(sed -n "s/^$1=//p" .env | tail -n 1)"
    value="${value%\"}"
    value="${value#\"}"
  fi
  printf '%s' "$value"
}

umask 077 # bản sao lưu có bản băm mật khẩu, chỉ chủ file được đọc
mkdir -p backups
# Tên có mã tiến trình, để hai lần sao lưu cùng giây không ghi đè lên nhau.
file="backups/lcd_$(date +%F_%H%M%S)_$$.dump"

# Ghi ra file tạm trước, để sao lưu hỏng giữa chừng không bị nhầm là bản dùng được.
trap 'rm -f "$file.partial"' EXIT
docker compose exec -T db pg_dump -U lcd -Fc lcd > "$file.partial"
mv "$file.partial" "$file"
echo "Đã sao lưu: $file"

# Bản ngoài máy: remote của rclone, nên là remote crypt bọc thư mục Drive của Đoàn trường (docs/chay-tren-ubuntu.md mục 5).
[[ "${1:-}" != "--local-only" ]] || exit 0
remote="$(env_value OFFSITE_REMOTE)"
if [[ -z "$remote" ]]; then
  echo "Chưa chép ra ngoài máy: .env chưa có OFFSITE_REMOTE (xem mục 5 trong docs/chay-tren-ubuntu.md)."
  exit 0
fi
# "tên:" là gốc của remote; "tên:thư/mục" thì thêm dấu / trước tên file.
target="${remote%/}"
[[ "$target" == *: ]] || target="$target/"

if ! rclone copyto "$file" "$target$(basename "$file")"; then
  echo "LỖI: chưa chép được $file ra $remote. Bản trong máy vẫn còn." >&2
  exit 1
fi
echo "Đã chép ra ngoài máy: $target$(basename "$file")"

# Chỉ dọn bản cũ trên remote sau khi bản mới đã lên, để lúc nào cũng còn ít nhất một bản ngoài máy.
if ! rclone delete "$remote" --max-depth 1 --min-age "${KEEP_DAYS}d" --include 'lcd_*.dump'; then
  echo "LỖI: chưa xóa được bản quá $KEEP_DAYS ngày trên $remote; bản mới đã chép xong." >&2
  exit 1
fi
