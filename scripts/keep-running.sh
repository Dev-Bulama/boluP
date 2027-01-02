#!/bin/bash
# For servers without Passenger (see "bash scripts/go-live.sh direct"). Keeps BOLUPONA running in the background; cron calls it every minute.
# It starts the app when it is not answering, restarts it after "touch tmp/restart.txt", and stops it while tmp/stopped exists.
export PATH="${PATH:+$PATH:}/usr/local/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.." || exit 1; mkdir -p tmp; sock="$PWD/tmp/app.sock"; pidfile=tmp/app.pid
# Started from PHP or cron, the server may not say where home is.
[ -x "$HOME/node22/bin/node" ] || { for h in "$(getent passwd "$(id -u)" | cut -d: -f6)" "$(dirname "$PWD")"; do [ -x "$h/node22/bin/node" ] && export HOME="$h" && break; done; }
node="$HOME/node22/bin/node"; [ -x "$node" ] || node=$(command -v node)
if command -v flock >/dev/null; then exec 9> tmp/keep.lock; if [ "$1" = visitor ]; then flock -n 9 || exit 0; else flock -w 90 9 || exit 1; fi; fi
healthy() { curl -s -m 8 --unix-socket "$sock" http://localhost/healthz 2>/dev/null | grep -q '"app":"ok"'; }
mine() { p=$(cat $pidfile 2>/dev/null); [ -n "$p" ] && kill -0 "$p" 2>/dev/null && tr '\0' ' ' < /proc/$p/cmdline 2>/dev/null | grep -q 'app\.js'; }
end() { if mine; then kill "$p"; for i in 1 2 3 4 5; do kill -0 "$p" 2>/dev/null || break; sleep 1; done; kill -9 "$p" 2>/dev/null; fi; rm -f "$sock" $pidfile; }
if [ -e tmp/stopped ]; then end; exit 0; fi
# The PHP file visitors come through follows the version in this folder.
if [ -e tmp/direct ]; then root=$(cat tmp/direct); b="${root:-$HOME/public_html}/bolupona-bridge/index.php"; if [ -f "$b" ]; then sed "s#@SOCKET@#$sock#; s#@APP@#$PWD#" scripts/bridge.php > tmp/bridge.new && ! cmp -s tmp/bridge.new "$b" && cat tmp/bridge.new > "$b"; rm -f tmp/bridge.new; fi; fi
age() { echo $(( $(date +%s) - $(stat -c %Y $pidfile 2>/dev/null || echo 0) )); }
# A busy server can need a minute to start the app. A start that is still going is waited for, never cut short.
settle() { while mine && [ "$(age)" -lt 90 ]; do healthy && return 0; sleep 1; done; healthy; }
[ -x "$node" ] || { echo "$(date '+%Y-%m-%d %H:%M:%S') Node.js was not found (home: $HOME)" >> tmp/starts.log; exit 1; }
if mine && [ ! tmp/restart.txt -nt $pidfile ]; then healthy && exit 0; sleep 3; settle && exit 0; fi
end; [ -f tmp/app.log ] && mv tmp/app.log tmp/app.log.old
echo "$(date '+%Y-%m-%d %H:%M:%S') starting (${1:-cron or Terminal}); before this: $(grep -v '^ *$' tmp/app.log.old 2>/dev/null | tail -1 | cut -c1-200)" >> tmp/starts.log; [ "$(wc -l < tmp/starts.log)" -gt 400 ] && tail -200 tmp/starts.log > tmp/starts.new && mv tmp/starts.new tmp/starts.log
# Few threads, because shared servers count every thread against the account.
PORT="$sock" UV_THREADPOOL_SIZE=2 setsid nohup "$node" --v8-pool-size=1 app.js > tmp/app.log 2>&1 < /dev/null 9>&- &
echo $! > $pidfile
settle && exit 0; echo "$(date '+%Y-%m-%d %H:%M:%S') did not start: $(tail -3 tmp/app.log | tr '\n' ' ' | cut -c1-400)" >> tmp/starts.log; exit 1
