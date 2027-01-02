#!/usr/bin/env bash
# Đưa web lên bản mới nhất của nhánh đang theo (UPDATE_BRANCH, mặc định develop) khi CI đã xanh.
# Cron gọi vài phút một lần, xem deploy/cron-lcd-scoring.
# Một bản bị lỗi không được tự chạy lại; xử lý xong thì gọi tay: bash scripts/auto-update.sh --retry
# Ngoài khung giờ UPDATE_HOURS thì bỏ qua lượt; cập nhật ngay không chờ khung giờ: bash scripts/auto-update.sh --now
set -Eeuo pipefail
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

# Máy chạy thử theo develop; máy dùng thật đặt UPDATE_BRANCH=main để chỉ nhận bản đã phát hành (CONTRIBUTING.md).
BRANCH="$(env_value UPDATE_BRANCH)"
readonly BRANCH="${BRANCH:-develop}"
readonly CI_CHECK=quality
readonly CHECK_RUNS_URL=https://api.github.com/repos/cat1454/lcd-scoring/commits
# Ghi mã bản đang cập nhật. Còn file này khi bắt đầu nghĩa là lần trước bị ngắt giữa chừng (mất điện, khởi động lại máy).
readonly IN_PROGRESS=.git/auto-update.in-progress
step="" # trống nghĩa là chưa bắt đầu cập nhật

log() { echo "$*"; }

# Đúng khi giờ hiện tại của máy nằm trong UPDATE_HOURS ("22-6" là từ 22 giờ tới trước 6 giờ sáng); để trống là mọi giờ.
in_update_hours() {
  local hours
  hours="$(env_value UPDATE_HOURS)"
  [[ -n "$hours" ]] || return 0
  if [[ ! "$hours" =~ ^([0-9]{1,2})-([0-9]{1,2})$ ]] || ((10#${BASH_REMATCH[1]} > 23 || 10#${BASH_REMATCH[2]} > 24)); then
    log "LỖI: UPDATE_HOURS=\"$hours\" không đúng dạng giờ-giờ, ví dụ 22-6. Chưa cập nhật."
    return 1
  fi
  local start=$((10#${BASH_REMATCH[1]})) end=$((10#${BASH_REMATCH[2]})) now
  now=$((10#$(date +%H)))
  if ((start <= end)); then
    ((now >= start && now < end))
  else
    ((now >= start || now < end))
  fi
}

# In ra "success", "pending" hoặc kết quả hỏng của lượt CI mới nhất.
ci_result() {
  curl -fsS --max-time 20 "$CHECK_RUNS_URL/$1/check-runs?check_name=$CI_CHECK" |
    jq -r '.check_runs | max_by(.id) | if .status == "completed" then .conclusion else "pending" end'
}

deploy() {
  step="lấy mã"
  git merge -q --ff-only "$1"
  step="build"
  docker compose build --quiet
  step="sao lưu"
  bash scripts/backup.sh
  step="cập nhật bảng"
  docker compose run --rm -T migrate
  step="chạy bản mới"
  docker compose up -d --wait
  # Nginx đang chạy không tự đọc lại file cấu hình vừa đổi.
  if [[ "$(docker compose config --services)" == *nginx* ]]; then
    docker compose up -d --force-recreate --no-deps --wait nginx
  fi
  rm -f "$IN_PROGRESS"
  step="dọn image cũ"
  docker image prune -f --filter label=com.docker.compose.project=lcd-scoring
}

update_to() {
  log "Bắt đầu cập nhật từ $(git rev-parse --short=7 HEAD) lên ${1:0:7}."
  deploy "$1"
  log "Đã cập nhật xong ${1:0:7}."
}

main() {
  # Build có thể lâu hơn khoảng cách giữa hai lần cron.
  exec 9> .git/auto-update.lock
  if ! flock -n 9; then
    [[ -n "${1:-}" ]] || return 0
    log "Đang có lượt cập nhật hoặc thao tác tay khác, hãy chạy lại sau."
    exit 1
  fi

  if [[ "$BRANCH" != develop && "$BRANCH" != main ]]; then
    log "LỖI: UPDATE_BRANCH=\"$BRANCH\" không hợp lệ, chỉ nhận develop hoặc main. Chưa cập nhật."
    exit 1
  fi
  # Đứng ở commit khác nghĩa là vừa quay lui bằng tay; giữ nguyên cho tới khi có người chuyển lại nhánh đang theo.
  [[ "$(git branch --show-current)" == "$BRANCH" ]] || return 0

  timeout 60 git fetch -q origin "$BRANCH"

  # Bản dở đã qua CI và có thể đã đổi CSDL, nên phải làm xong trước khi xét bản mới hơn.
  if [[ -s "$IN_PROGRESS" ]]; then
    update_to "$(cat "$IN_PROGRESS")"
    return 0
  fi

  # Chạy tay (--retry, --now) thì không chờ khung giờ.
  if [[ -z "${1:-}" ]] && ! in_update_hours; then return 0; fi

  local target
  target="$(git rev-parse "origin/$BRANCH")"
  if [[ "$(git rev-parse HEAD)" == "$target" && "${1:-}" != "--retry" ]]; then return 0; fi

  local result
  result="$(ci_result "$target")"
  if [[ "$result" == "pending" ]]; then return 0; fi
  if [[ "$result" != "success" ]]; then
    log "Chưa cập nhật lên ${target:0:7}: CI không đạt ($result)."
    return 0
  fi

  echo "$target" > "$IN_PROGRESS"
  sync "$IN_PROGRESS"
  update_to "$target"
}

on_error() {
  if [[ $BASH_SUBSHELL -gt 0 ]]; then return; fi
  if [[ -z "$step" ]]; then
    log "Không kiểm tra được bản mới, lượt sau thử lại."
    return
  fi
  rm -f "$IN_PROGRESS"
  log "LỖI ở bước \"$step\". Xem mục 6 trong docs/chay-tren-ubuntu.md."
}
trap on_error ERR
main "$@"
