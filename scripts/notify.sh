#!/usr/bin/env bash
# Gửi một dòng cảnh báo ra ngoài nếu .env có ALERT_URL; không có thì chỉ in ra.
# Cách dùng: bash scripts/notify.sh "<nội dung>"
# ALERT_URL nhận POST dạng form với trường text, ví dụ bot Telegram:
#   https://api.telegram.org/bot<mã bot>/sendMessage?chat_id=<mã nhóm>   (xem mục 8 trong docs/chay-tren-ubuntu.md)
# Gửi không được thì chỉ in lỗi và vẫn thoát mã 0, để không làm hỏng script gọi nó.
set -uo pipefail
cd "$(dirname "$0")/.."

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

message="[lcd-scoring trên $(hostname)] ${1:-Không có nội dung}"
echo "$message"

url="$(env_value ALERT_URL)"
[[ -n "$url" ]] || exit 0
if ! curl -fsS --max-time 20 -o /dev/null --data-urlencode "text=$message" "$url"; then
  echo "Không gửi được cảnh báo tới ALERT_URL." >&2
fi
exit 0
