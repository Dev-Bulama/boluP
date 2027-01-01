#!/bin/bash
# Makes the domain show BOLUPONA instead of an older site such as WordPress, on cPanel servers with Passenger.
#   bash scripts/go-live.sh          switch, test, and put the old site back by itself if the test fails
#   bash scripts/go-live.sh undo     put the old site back
# Nothing is deleted: the old site's start files are moved to ~/old-site-start-files. Its other files and database are not touched.
# DOCROOT=/path/to/folder can be set when the domain does not use public_html.
app=$(cd "$(dirname "$0")/.." && pwd); keep="$HOME/old-site-start-files"; cd "$app" || exit 1
node="$(command -v node)"; [ -x "$HOME/node22/bin/node" ] && node="$HOME/node22/bin/node"; stop() { echo; echo "STOPPED: $1"; exit 1; }
[ -n "$node" ] || stop "Node.js was not found."; "$node" -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' || stop "Node.js 22 or newer is needed."
[ -f .env ] || stop "Settings are missing. Run: npm run configure"; [ -d node_modules/express ] || stop "Packages are missing. Run: npm install --omit=dev --maxsockets=1"
url=$("$node" -e 'process.loadEnvFile(".env"); console.log(((process.env.APP_URL || "") + (process.env.BASE_PATH || "")).replace(/\/+$/, ""))'); host=$(echo "$url" | sed -E 's#^https?://([^/:]+).*#\1#'); base=$(echo "$url" | sed -E 's#^https?://[^/]+##')
root="${DOCROOT:-}"; [ -n "$root" ] || root=$(uapi DomainInfo single_domain_data domain="$host" 2>/dev/null | sed -n 's/^ *documentroot: *//p' | head -1); [ -d "$root" ] || root="$HOME/public_html"; [ -d "$root" ] || stop "The website folder was not found."
case "$root/" in "$app/"*) stop "The domain's folder is inside the app folder ($root). Ask for help before going on.";; esac
list="index.php index.html index.htm default.html coming-soon.html .htaccess"
restore() { [ -d "$keep" ] || return 1; rm -f "$root/.htaccess"; for f in $list; do [ -e "$keep/$f" ] && mv "$keep/$f" "$root/$f"; done; rmdir "$keep"; }
if [ "$1" = undo ]; then restore || stop "There is nothing to put back."; echo "The old site is back in $root"; exit 0; fi
[ -e "$keep" ] && stop "$keep already exists, so the switch was made before. To go back first: bash scripts/go-live.sh undo"

echo "1. Starting BOLUPONA privately"; port=$((20000 + RANDOM % 20000)); log=$(mktemp); PORT=$port "$node" app.js > "$log" 2>&1 & pid=$!; ok=; for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; out=$(curl -s -m 5 "http://127.0.0.1:$port$base/healthz"); case "$out" in *'"database":"ok"'*) ok=1; break;; esac; done
code=$(curl -s -m 15 -o /dev/null -w '%{http_code}' -H 'x-forwarded-proto: https' "http://127.0.0.1:$port$base/"); kill $pid 2>/dev/null; wait $pid 2>/dev/null
[ -n "$ok" ] || { tail -8 "$log"; stop "The app itself does not run yet. It answered: ${out:-nothing}. The old site was not changed."; }; [ "$code" = 200 ] || { tail -8 "$log"; stop "The home page answered $code. Run: npm run setup. The old site was not changed."; }; rm -f "$log"; echo "   It works: $out"

# An earlier version of the guide added these three lines. Passenger refuses them there, so they are taken out.
if grep -q 'PassengerNodejs .*/node22/bin/node' "$root/.htaccess" 2>/dev/null; then sed -i '/^<IfModule mod_passenger.c>$/{N;N;/PassengerNodejs .*\/node22\/bin\/node\n<\/IfModule>$/d}' "$root/.htaccess" && echo "   Removed the old PassengerNodejs lines from .htaccess"; fi

touch tmp/restart.txt 2>/dev/null; out=$(curl -skL -m 25 "$url/healthz?t=$RANDOM" 2>/dev/null)
case "$out" in *'"app":"ok"'*) echo; echo "RESULT: LIVE"; echo "BOLUPONA already answers at $url. Sign in at $url/admin/login"; exit 0;; esac

# A small test folder shows whether this is the right website folder and whether Passenger is switched on. The old site is not involved.
echo "2. Asking the web server whether it can run apps"; t="bolupona-check-$RANDOM$RANDOM"; mkdir "$root/$t"; echo passenger-yes > "$root/$t/yes.txt"; echo passenger-no > "$root/$t/no.txt"; printf '<IfModule mod_rewrite.c>\n  RewriteEngine Off\n</IfModule>\n<IfModule !mod_passenger.c>\n  DirectoryIndex no.txt\n</IfModule>\n<IfModule mod_passenger.c>\n  PassengerEnabled off\n  DirectoryIndex yes.txt\n</IfModule>\n' > "$root/$t/.htaccess"; chmod 755 "$root/$t"; chmod 644 "$root/$t"/* "$root/$t/.htaccess"
out=$(curl -skL -m 25 -w ' [status %{http_code}]' "${url%$base}/$t/" 2>&1 | tr -d '\n'); rm -r "${root:?}/$t"
case "$out" in
  *passenger-yes*|*"| BOLUPONA"*) echo "   Yes, Passenger is on.";;
  *"Phusion Passenger"*) echo; echo "RESULT: APP-NOT-STARTED"; echo "Passenger is on but could not start the app. Usually the server has no Node.js of its own. Ask the host to install ea-nodejs22."; echo "The old site's files were not changed."; exit 4;;
  *passenger-no*) echo; echo "RESULT: PASSENGER-OFF"; echo "The web server has no Passenger, so no Node.js app can run on this account yet. Only the host can switch it on."; echo "The app itself is installed and working. The old site was not changed."; exit 2;;
  *) echo; echo "RESULT: FOLDER-UNKNOWN"; echo "The test page in $root did not appear at $url, so this may not be the folder of the domain."; echo "Answer: $(echo "$out" | sed 's/<[^>]*>/ /g' | tr -s ' ' | cut -c1-300)"; echo "$out" | grep -o '\[status [0-9]*\]$'; echo "The old site was not changed."; exit 3;;
esac

echo "3. Switching $root"; mkdir "$keep" && chmod 700 "$keep" || stop "Could not create $keep"; for f in $list; do [ -e "$root/$f" ] && mv "$root/$f" "$keep/$f"; done
# Other websites often live in folders inside this one and inherit this file, so the server's PHP lines are kept
# and only the old site's own files are closed: those directly in this folder and in wp- folders.
php=""; [ -f "$keep/.htaccess" ] && php=$(awk '/^# *(php -- )?BEGIN cPanel-generated/{k=1} k{print} /^# *(php -- )?END cPanel-generated/{k=0;next} !k && /^[ \t]*(AddHandler|AddType)[ \t].*httpd.*php/{print}' "$keep/.htaccess")
cat > "$root/.htaccess" <<X
# BOLUPONA. The files that were here are in $keep
<IfModule mod_passenger.c>
  PassengerEnabled on
</IfModule>
$php
# The old site stays private while it is switched off.
<If "%{REQUEST_FILENAME} =~ m#^$root/(wp-[^/]+/.*|[^/]+)\.(php[0-9]?|phtml|sql|log|ini|bak)\$#">
  Require all denied
</If>
X
chmod 644 "$root/.htaccess"; mkdir -p tmp; touch tmp/restart.txt

echo "4. Testing $url"; good=; for i in 1 2 3 4 5 6 7 8; do sleep 3; out=$(curl -skL -m 25 -w ' [status %{http_code}]' "$url/healthz?t=$RANDOM" 2>&1 | tr -d '\n'); case "$out" in *'"app":"ok"'*) good=1; break;; esac; done
if [ -n "$good" ]; then echo; echo "DONE. BOLUPONA is live at $url"; echo "Sign in at $url/admin/login"; echo "To go back to the old site: bash scripts/go-live.sh undo"; exit 0; fi
restore; echo; echo "RESULT: APP-NOT-STARTED"; echo "Passenger is on but did not start the app, so the old site has been put back. Usually the server has no Node.js of its own, or the app is not registered for this domain."; echo "Folder: $root"; echo "Answer: $(echo "$out" | sed 's/<[^>]*>/ /g' | tr -s ' ' | cut -c1-300)"; echo "$out" | grep -o '\[status [0-9]*\]$'; exit 1
