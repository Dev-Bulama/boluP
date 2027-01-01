#!/bin/bash
# Updates the site from GitHub.
#   bash scripts/deploy.sh            update now, if there is something new
#   bash scripts/deploy.sh auto-on    do that every 5 minutes, and add the site's other cron jobs if they are missing
#   bash scripts/deploy.sh auto-off   stop automatic updates
# An update that touches the database makes a backup first. Every update goes back to the previous code when the new version does not start. A version that failed is not tried again by cron.
main() {
  app=$(cd "$(dirname "$0")/.." && pwd); cd "$app" || exit 1; mkdir -p tmp; [ -x "$HOME/node22/bin/node" ] && PATH="$HOME/node22/bin:$PATH"; export PATH GIT_TERMINAL_PROMPT=0; say() { echo "$(date '+%Y-%m-%d %H:%M') $*"; }
  tag="$app/scripts/deploy.sh cron"
  case "$1" in
    auto-on)
      old=$(crontab -l 2>/dev/null); new="$old"; add() { echo "$old" | grep -v '^ *#' | grep -q "$1" || new="$new"$'\n'"$2"; }
      [ -e tmp/direct ] && add 'keep-running\.sh' "* * * * * bash $app/scripts/keep-running.sh >/dev/null 2>&1"; add 'scripts/cron\.js' "*/5 * * * * cd $app && $(command -v node) scripts/cron.js >/dev/null 2>&1"; add 'scripts/deploy\.sh' "*/5 * * * * bash $tag >> $app/tmp/deploy.log 2>&1"
      if [ -n "$old" ]; then echo "$old" > tmp/crontab-before.txt; fi; echo "$new" | sed '/./,$!d' | crontab - && crontab -l | grep -q 'scripts/deploy\.sh' || { echo "This server does not allow cron changes from the Terminal. Add these in cPanel > Cron Jobs:"; echo "$new" | grep "$app"; exit 1; }
      echo "Automatic updates are ON. Anything pushed to $(git rev-parse --abbrev-ref HEAD) goes live within about 5 minutes."; echo; echo "Your cron jobs:"; crontab -l; exit 0;;
    auto-off) crontab -l 2>/dev/null | grep -v 'scripts/deploy\.sh' | crontab -; echo "Automatic updates are OFF."; exit 0;;
  esac
  if command -v flock >/dev/null; then exec 8> tmp/deploy.lock; flock -n 8 || { [ "$1" = cron ] || echo "Another update is running."; exit 0; }; fi
  [ -f tmp/deploy.log ] && [ "$(wc -c < tmp/deploy.log)" -gt 500000 ] && tail -c 100000 tmp/deploy.log > tmp/deploy.log.old && : > tmp/deploy.log
  branch=$(git symbolic-ref --short HEAD 2>/dev/null) || { say "STOPPED: this folder is on a single version, not a branch."; exit 1; }
  git fetch -q origin "$branch" 8>&- || { say "STOPPED: GitHub could not be reached. The site was not changed."; exit 1; }
  from=$(git rev-parse HEAD); to=$(git rev-parse FETCH_HEAD)
  git merge-base --is-ancestor "$to" "$from" 2>/dev/null && { [ "$1" = cron ] || echo "Already up to date."; exit 0; }
  [ "$1" = cron ] && [ "$(cat tmp/deploy-failed 2>/dev/null)" = "$to" ] && exit 0
  say "Updating ${from:0:7} to ${to:0:7}"; fail() { echo "$to" > tmp/deploy-failed; say "STOPPED: $1"; exit 1; }
  changed() { ! git diff --quiet "$from" "$to" -- "$@"; }
  if changed server/db; then node -e 'require("./server/services/backup").create().then((n) => console.log("  Backup: " + n)).catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => require("./server/db").destroy())' 8>&- || fail "The backup failed, so nothing was changed."; fi
  git diff --quiet -- package-lock.json || git checkout -q -- package-lock.json; git merge -q --ff-only "$to" 8>&- || fail "Files were edited on this server, or the history was rewritten. The site was not changed. See: git status"
  packages() { for i in 1 2 3; do npm install --omit=dev --maxsockets=1 --no-audit --no-fund --loglevel=error 8>&- && return 0; done; return 1; }
  healthy() { touch tmp/restart.txt; if [ -e tmp/direct ]; then bash scripts/keep-running.sh 8>&-; return; fi; url=$(node -e 'process.loadEnvFile(".env"); console.log((process.env.APP_URL || "") + (process.env.BASE_PATH || ""))'); for i in 1 2 3 4 5 6; do sleep 3; curl -skL -m 20 "$url/healthz" | grep -q '"app":"ok","database":"ok"' && return 0; done; return 1; }
  ok=1; if changed package.json package-lock.json; then packages || ok=; fi; [ -n "$ok" ] && { node scripts/migrate.js 8>&- || ok=; }; if [ -n "$ok" ] && changed server/db/seeds scripts/generate-store-files.js; then node scripts/seed.js 8>&- || ok=; fi
  [ -n "$ok" ] && healthy && { rm -f tmp/deploy-failed; say "DONE: ${to:0:7} is live"; exit 0; }
  [ -e tmp/direct ] && tail -5 tmp/app.log; git checkout -q -- package-lock.json; git reset -q --keep "$from"; changed package.json package-lock.json && packages; healthy && back="The previous version is running again." || back="The previous version did not start either. See tmp/app.log"; fail "The new version did not start. $back"
}
main "$@"; exit
