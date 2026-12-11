#!/bin/bash
# 凌哥工作台 · 每日巡检：保证服务常驻、今日灵感包存在、储备池填满
# 由 launchd 每 30 分钟调用；同一北京自然日内只重建一次。

WB="/Users/pro/Doubao/chats/2026-12-11/new-chat-2/凌哥工作台"
PORT=43123
LOG="$WB/.runtime/daily.log"
B="http://127.0.0.1:$PORT"
TODAY=$(TZ=Asia/Shanghai date +%Y-%m-%d)

mkdir -p "$WB/.runtime"
echo "=== $(TZ=Asia/Shanghai date '+%F %T') 巡检 $TODAY ===" >> "$LOG"

# 1) 服务不在就拉起
if ! lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "server down, starting" >> "$LOG"
  cd "$WB" || exit 1
  nohup /usr/bin/python3 serve.py $PORT >> "$WB/.runtime/server.log" 2>&1 < /dev/null &
  for i in $(seq 1 20); do
    sleep 1
    lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1 && break
  done
  lsof -nP -iTCP:$PORT -sTCP:LISTEN -t | head -1 > "$WB/.runtime/server.pid"
fi

# 2) 今日包不存在或条数不足 → 重建（北京时间换日即触发一次）
INFO=$(curl -s --max-time 8 "$B/api/daily")
DATE=$(printf '%s' "$INFO" | /usr/bin/python3 -c 'import sys,json
try:
    d=json.load(sys.stdin); p=d.get("pack") or {}
    print(p.get("date") or "", len(p.get("items") or []), len(p.get("reserve") or []))
except Exception:
    print("", 0, 0)')
set -- $DATE
PK_DATE=${1:-}; PK_N=${2:-0}; PK_R=${3:-0}
echo "pack=$PK_DATE n=$PK_N reserve=$PK_R" >> "$LOG"

if [ "$PK_DATE" != "$TODAY" ] || [ "$PK_N" -lt 6 ]; then
  echo "rebuild -> $TODAY" >> "$LOG"
  curl -s --max-time 600 -X POST "$B/api/rebuild" -H 'Content-Type: application/json' -d '{}' >> "$LOG" 2>&1
  echo >> "$LOG"
elif [ "$PK_R" -lt 6 ]; then
  echo "topup reserve" >> "$LOG"
  curl -s --max-time 20 -X POST "$B/api/topup" -H 'Content-Type: application/json' -d '{}' >> "$LOG" 2>&1
  echo >> "$LOG"
fi

# 3) 同步今日包与配图到 TOS（云端/公网实时读取）
/usr/bin/python3 "$WB/同步云端.py" >> "$LOG" 2>&1
echo "sync done" >> "$LOG"
