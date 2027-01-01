#!/bin/bash
# Makes the domain show BOLUPONA instead of an older site such as WordPress, on cPanel servers with Passenger.
#   bash scripts/go-live.sh          switch, test, and put the old site back by itself if the test fails
#   bash scripts/go-live.sh direct   the same without Passenger: the app runs in the background and a small PHP file passes visitors to it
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
restore() { [ -d "$keep" ] || return 1; rm -f "$root/.htaccess"; for f in $list; do [ -e "$keep/$f" ] && mv "$keep/$f" "$root/$f"; done; rm -rf "${root:?}/bolupona-bridge"; rmdir "$keep"; }
sock="$app/tmp/app.sock"; quit() { touch "$app/tmp/stopped"; bash "$app/scripts/keep-running.sh"; }
if [ "$1" = undo ]; then restore || stop "There is nothing to put back."; [ -e tmp/direct ] && { rm -f tmp/direct; quit; }; echo "The old site is back in $root"; exit 0; fi
[ -e "$keep" ] && stop "$keep already exists, so the switch was made before. To go back first: bash scripts/go-live.sh undo"

echo "1. Starting BOLUPONA privately"; port=$((20000 + RANDOM % 20000)); log=$(mktemp); PORT=$port "$node" app.js > "$log" 2>&1 & pid=$!; ok=; for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; out=$(curl -s -m 5 "http://127.0.0.1:$port$base/healthz"); case "$out" in *'"database":"ok"'*) ok=1; break;; esac; done
code=$(curl -s -m 15 -o /dev/null -w '%{http_code}' -H 'x-forwarded-proto: https' "http://127.0.0.1:$port$base/"); kill $pid 2>/dev/null; wait $pid 2>/dev/null
[ -n "$ok" ] || { tail -8 "$log"; stop "The app itself does not run yet. It answered: ${out:-nothing}. The old site was not changed."; }; [ "$code" = 200 ] || { tail -8 "$log"; stop "The home page answered $code. Run: npm run setup. The old site was not changed."; }; rm -f "$log"; echo "   It works: $out"

# An earlier version of the guide added these three lines. Passenger refuses them there, so they are taken out.
if grep -q 'PassengerNodejs .*/node22/bin/node' "$root/.htaccess" 2>/dev/null; then sed -i '/^<IfModule mod_passenger.c>$/{N;N;/PassengerNodejs .*\/node22\/bin\/node\n<\/IfModule>$/d}' "$root/.htaccess" && echo "   Removed the old PassengerNodejs lines from .htaccess"; fi

# Moves the old start files away, and keeps what other websites inside this folder inherit.
switch() { mkdir "$keep" && chmod 700 "$keep" || stop "Could not create $keep"; for f in $list; do [ -e "$root/$f" ] && mv "$root/$f" "$keep/$f"; done; }
# Other websites often live in folders inside this one and inherit this file, so the server's PHP lines are kept
# and only the old site's own files are closed: those directly in this folder and in wp- folders.
phplines() { php=""; [ -f "$keep/.htaccess" ] && php=$(awk '/^# *(php -- )?BEGIN cPanel-generated/{k=1} k{print} /^# *(php -- )?END cPanel-generated/{k=0;next} !k && /^[ \t]*(AddHandler|AddType)[ \t].*httpd.*php/{print}' "$keep/.htaccess"); }
deny() { cat <<X
# The old site stays private while it is switched off.
<If "%{REQUEST_FILENAME} =~ m#^$root/(wp-[^/]+/.*|[^/]+)\.(php[0-9]?|phtml|sql|log|ini|bak)\$#">
  Require all denied
</If>
X
}

if [ "$1" = direct ]; then
  [ -z "$base" ] || stop "This way only works when the site is at the root of the domain."; re=$(echo "${host#www.}" | sed 's/\./\\./g')
  bridge() { mkdir -p "$1" && sed "s#@SOCKET@#$sock#; s#@APP@#$app#" scripts/bridge.php > "$1/index.php" && chmod 755 "$1" && chmod 644 "$1/index.php"; }
  echo "2. Starting BOLUPONA in the background"; rm -f tmp/stopped; bash scripts/keep-running.sh || { tail -5 tmp/app.log; quit; stop "It did not stay running. The old site was not changed."; }; echo "   Running"
  echo "3. Asking the web server whether it can pass visitors to it"; files=; t="bolupona-check-$RANDOM$RANDOM"; mkdir "$root/$t"; chmod 755 "$root/$t"; ln -s "$app/public" "$root/$t/files"; bridge "$root/$t/bolupona-bridge"
  printf 'RewriteEngine On\nRewriteRule ^healthz$ bolupona-bridge/index.php [L]\n' > "$root/$t/.htaccess"; chmod 644 "$root/$t/.htaccess"
  out=$(curl -skL -m 20 -w ' [status %{http_code}]' "$url/$t/healthz" 2>&1 | tr -d '\n'); [ "$(curl -skL -m 20 "$url/$t/files/brand/logo.svg" | cksum)" = "$(cksum < public/brand/logo.svg)" ] && files=1; rm -r "${root:?}/$t"
  case "$out" in *'"app":"ok"'*) ;; *) quit; echo; echo "RESULT: NO-WAY-THROUGH"; echo "The server did not pass the test visitor on. The old site was not changed."; echo "Answer: $(echo "$out" | sed 's/<[^>]*>/ /g' | tr -s ' ' | cut -c1-300)"; exit 5;; esac
  echo "   Yes"; echo "4. Switching $root"; switch; phplines; bridge "$root/bolupona-bridge"; echo "$root" > tmp/direct
  { echo "# BOLUPONA. The files that were here are in $keep"
    echo "# File uploads: PHP must hand them on untouched."; printf '<IfModule mod_headers.c>\n  <If "%%{HTTP_HOST} == \x27%s\x27">\n    RequestHeader edit Content-Type "^multipart/form-data" "application/x-bolupona-upload"\n  </If>\n</IfModule>\n' "$host"
    echo "RewriteEngine On"; echo "# Only this domain: other websites in folders here carry on as before."; echo "RewriteCond %{HTTP_HOST} !^(www\\.)?$re(:[0-9]+)?\$ [NC]"; [ -f "$keep/.htaccess" ] && grep -q '^RewriteRule \. /index.php' "$keep/.htaccess" && { echo "RewriteCond %{REQUEST_FILENAME} !-f"; echo "RewriteCond %{REQUEST_FILENAME} !-d"; echo "RewriteRule . /index.php [L]"; echo "RewriteCond %{HTTP_HOST} !^(www\\.)?$re(:[0-9]+)?\$ [NC]"; }; echo "RewriteRule ^ - [L]"; echo 'RewriteRule ^\.well-known/ - [L]'
    [ "${url#https}" != "$url" ] && { echo "RewriteCond %{HTTPS} !=on [OR]"; echo "RewriteCond %{HTTP_HOST} !^$(echo "$host" | sed 's/\./\\./g')(:[0-9]+)?\$ [NC]"; echo "RewriteRule ^ $url%{REQUEST_URI} [R=302,NE,L]"; }
    [ -n "$files" ] && ln -s "$app/public" "$root/bolupona-bridge/files" && { echo "# Styles, scripts and fonts come straight from the disk."; echo "RewriteCond $app/public%{REQUEST_URI} -f"; echo 'RewriteRule ^((build|fonts)/.+)$ bolupona-bridge/files/$1 [L]'; printf '<IfModule mod_headers.c>\n  <If "%%{HTTP_HOST} == \x27%s\x27 && %%{THE_REQUEST} =~ m#^[A-Z]+ /(build|fonts)/#">\n    Header set Cache-Control "public, max-age=31536000, immutable"\n    Header set X-Content-Type-Options "nosniff"\n  </If>\n</IfModule>\n' "$host"; }
    echo 'RewriteRule !^bolupona-bridge/ bolupona-bridge/index.php [L]'; echo "$php"; deny; } > "$root/.htaccess"; chmod 644 "$root/.htaccess"
  echo "5. Testing $url"; good=; for i in 1 2 3 4; do sleep 2; out=$(curl -skL -m 25 -w ' [status %{http_code}]' "$url/healthz?t=$RANDOM" 2>&1 | tr -d '\n'); home=$(curl -skL -m 25 -o /dev/null -w '%{http_code}' "$url/"); case "$out$home" in *'"app":"ok"'*200) good=1; break;; esac; done
  if [ -n "$good" ]; then echo; echo "DONE. BOLUPONA is live at $url"; echo "Sign in at $url/admin/login"; echo; echo "IMPORTANT: add this in cPanel > Cron Jobs, every minute. It restarts the site if the server stops it:"; echo "bash $app/scripts/keep-running.sh >/dev/null 2>&1"; echo; echo "To go back to the old site: bash scripts/go-live.sh undo"; exit 0; fi
  restore; rm -f tmp/direct; quit; echo; echo "RESULT: TEST-FAILED"; echo "The old site has been put back. Home page: $home. Answer: $(echo "$out" | sed 's/<[^>]*>/ /g' | tr -s ' ' | cut -c1-300)"; exit 1
fi

touch tmp/restart.txt 2>/dev/null; out=$(curl -skL -m 25 "$url/healthz?t=$RANDOM" 2>/dev/null)
case "$out" in *'"app":"ok"'*) echo; echo "RESULT: LIVE"; echo "BOLUPONA already answers at $url. Sign in at $url/admin/login"; exit 0;; esac

# A small test folder shows whether this is the right website folder and whether Passenger is switched on. The old site is not involved.
echo "2. Asking the web server whether it can run apps"; t="bolupona-check-$RANDOM$RANDOM"; mkdir "$root/$t"; echo passenger-yes > "$root/$t/yes.txt"; echo passenger-no > "$root/$t/no.txt"; printf '<IfModule mod_rewrite.c>\n  RewriteEngine Off\n</IfModule>\n<IfModule !mod_passenger.c>\n  DirectoryIndex no.txt\n</IfModule>\n<IfModule mod_passenger.c>\n  PassengerEnabled off\n  DirectoryIndex yes.txt\n</IfModule>\n' > "$root/$t/.htaccess"; chmod 755 "$root/$t"; chmod 644 "$root/$t"/* "$root/$t/.htaccess"
out=$(curl -skL -m 25 -w ' [status %{http_code}]' "${url%$base}/$t/" 2>&1 | tr -d '\n'); rm -r "${root:?}/$t"
case "$out" in
  *passenger-yes*|*"| BOLUPONA"*) echo "   Yes, Passenger is on.";;
  *"Phusion Passenger"*) echo; echo "RESULT: APP-NOT-STARTED"; echo "Passenger is on but could not start the app. Usually the server has no Node.js of its own. Ask the host to install ea-nodejs22."; echo "The old site's files were not changed."; exit 4;;
  *passenger-no*) echo; echo "RESULT: PASSENGER-OFF"; echo "The web server has no Passenger, so the normal way is closed. Without the host you can try: bash scripts/go-live.sh direct"; echo "The app itself is installed and working. The old site was not changed."; exit 2;;
  *) echo; echo "RESULT: FOLDER-UNKNOWN"; echo "The test page in $root did not appear at $url, so this may not be the folder of the domain."; echo "Answer: $(echo "$out" | sed 's/<[^>]*>/ /g' | tr -s ' ' | cut -c1-300)"; echo "$out" | grep -o '\[status [0-9]*\]$'; echo "The old site was not changed."; exit 3;;
esac

echo "3. Switching $root"; switch
phplines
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
