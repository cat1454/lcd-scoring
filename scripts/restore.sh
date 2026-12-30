#!/usr/bin/env bash
# Khôi phục một bản sao lưu vào CSDL mới, không đụng CSDL đang chạy.
# Cách dùng: bash scripts/restore.sh backups/<tên file>.dump
set -euo pipefail

file=$(realpath -e "${1:?Thiếu file sao lưu. Cách dùng: bash scripts/restore.sh backups/<tên file>.dump}")
cd "$(dirname "$0")/.."
target=lcd_restored

# Lệnh createdb báo lỗi và dừng nếu CSDL này đã có, nên không ghi đè lần khôi phục trước.
docker compose exec -T db createdb -U lcd "$target"
if ! docker compose exec -T db pg_restore -U lcd -d "$target" --exit-on-error --single-transaction < "$file"; then
  docker compose exec -T db dropdb -U lcd "$target"
  echo "Khôi phục không thành công, đã xóa CSDL $target." >&2
  exit 1
fi

# In số dòng từng bảng của hai CSDL để so.
count_rows() {
  docker compose exec -T db psql -U lcd -d "$1" -At -F : -c "
    select table_schema || '.' || table_name,
      (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]
    from information_schema.tables
    where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema') order by 1"
}
restored=$(count_rows "$target")
echo "Đã khôi phục vào CSDL $target."

# CSDL đang chạy có thể đã mất hoặc hỏng; khi đó chỉ in bản khôi phục.
current=$(count_rows lcd) || echo "Không đọc được CSDL đang chạy, bỏ qua phần so sánh." >&2
echo "Số dòng từng bảng (đang chạy | khôi phục):"
join -t: -a1 -a2 -e '-' -o 0,1.2,2.2 <(sort <<< "$current") <(sort <<< "$restored") | awk -F: '$1 != "-" { printf "  %-40s %8s | %s\n", $1, $2, $3 }'
