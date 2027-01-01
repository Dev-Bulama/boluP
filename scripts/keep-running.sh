#!/bin/bash
# For servers without Passenger (see "bash scripts/go-live.sh direct"). Keeps BOLUPONA running in the background; cron calls it every minute.
# It starts the app when it is not answering, restarts it after "touch tmp/restart.txt", and stops it while tmp/stopped exists.
cd "$(dirname "$0")/.." || exit 1; mkdir -p tmp; sock="$PWD/tmp/app.sock"; pidfile=tmp/app.pid
node="$HOME/node22/bin/node"; [ -x "$node" ] || node=$(command -v node)
if command -v flock >/dev/null; then exec 9> tmp/keep.lock; flock -w 40 9 || exit 1; fi
healthy() { curl -s -m 8 --unix-socket "$sock" http://localhost/healthz 2>/dev/null | grep -q '"app":"ok"'; }
mine() { p=$(cat $pidfile 2>/dev/null); [ -n "$p" ] && kill -0 "$p" 2>/dev/null && tr '\0' ' ' < /proc/$p/cmdline 2>/dev/null | grep -q 'app\.js'; }
end() { if mine; then kill "$p"; for i in 1 2 3 4 5; do kill -0 "$p" 2>/dev/null || break; sleep 1; done; kill -9 "$p" 2>/dev/null; fi; rm -f "$sock" $pidfile; }
if [ -e tmp/stopped ]; then end; exit 0; fi
# The PHP file visitors come through follows the version in this folder.
if [ -e tmp/direct ]; then root=$(cat tmp/direct); b="${root:-$HOME/public_html}/bolupona-bridge/index.php"; if [ -f "$b" ]; then sed "s#@SOCKET@#$sock#; s#@APP@#$PWD#" scripts/bridge.php > tmp/bridge.new && ! cmp -s tmp/bridge.new "$b" && cat tmp/bridge.new > "$b"; rm -f tmp/bridge.new; fi; fi
if mine && [ ! tmp/restart.txt -nt $pidfile ]; then healthy && exit 0; sleep 3; healthy && exit 0; fi
end; [ -f tmp/app.log ] && mv tmp/app.log tmp/app.log.old
# Few threads, because shared servers count every thread against the account.
PORT="$sock" UV_THREADPOOL_SIZE=2 setsid nohup "$node" --v8-pool-size=1 app.js > tmp/app.log 2>&1 < /dev/null 9>&- &
echo $! > $pidfile
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do sleep 1; healthy && exit 0; done; exit 1
