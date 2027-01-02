#!/bin/bash
# Says what is happening with the site on this server, then starts it if it is down. Shows no passwords or keys.
#   bash scripts/doctor.sh
cd "$(dirname "$0")/.." || exit 1; [ -x "$HOME/node22/bin/node" ] && PATH="$HOME/node22/bin:$PATH"; part() { echo; echo "== $1"; }
part "Version"; git log -1 --format='%h %cd'; git status --short | head -5; echo "node $(node -v 2>&1)"; [ -e tmp/deploy-failed ] && echo "update that failed: $(cut -c1-7 tmp/deploy-failed)"
part "Scheduled jobs"; crontab -l 2>&1 | grep -v '^ *#' | sed 's/token=[^& ]*/token=***/g'
part "Limits"; echo "processes: $(ps -u "$(id -u)" --no-headers 2>/dev/null | wc -l) running, $(ulimit -u) allowed; memory limit: $(ulimit -v)"; ps -u "$(id -u)" -o pid,etime,rss,args 2>/dev/null | cut -c1-110 | head -30
part "Last updates"; tail -15 tmp/deploy.log 2>/dev/null; part "Last starts"; tail -8 tmp/starts.log 2>/dev/null; part "Site log"; tail -8 tmp/app.log.old 2>/dev/null; echo ...; tail -12 tmp/app.log 2>/dev/null
part "Starting"; [ -e tmp/stopped ] && echo "The site was stopped on purpose (tmp/stopped exists)."; t=$(date +%s); if bash scripts/keep-running.sh; then echo "RESULT: RUNNING (ready in $(($(date +%s) - t)) seconds)"; else echo "RESULT: NOT RUNNING after $(($(date +%s) - t)) seconds"; tail -15 tmp/app.log; fi
