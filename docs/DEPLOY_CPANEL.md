# Put BOLUPONA online with cPanel

The examples use your account name `h6k2r6v4` and `bolupona.com`. Allow about half an hour. Copy one box at a time into **cPanel > Terminal**.

## Before you start
- In the **Software** part of cPanel you need **Setup Node.js App** with version **22** or newer. If you have **Application Manager** instead, see [that section](#if-you-have-application-manager-instead).
- If a website already lives in `public_html`, back it up. An old `index.html` or `index.php` there can appear instead of the new site, so rename it.

## 1. Create the database
**cPanel > MySQL Databases.** Create a database (`bolupona`), then a user with a strong generated password. Add the user to the database with **ALL PRIVILEGES**. cPanel puts your account name in front of both, for example `h6k2r6v4_bolupona`. Keep the three values.

## 2. Download the site

```bash
cd ~ && git clone --depth 1 --branch claude/quirky-davinci-seemh4 https://github.com/Dev-Bulama/boluP.git bolupona
```

If you later merge into `main`, use `--branch main`.

*No Git?* Upload `bolupona-cpanel.zip` with File Manager and extract it into a folder called `bolupona`.

## 3. Create the Node.js app
**cPanel > Setup Node.js App > Create Application**

| Field | Value |
|---|---|
| Node.js version | 22 or newer |
| Application mode | Production |
| Application root | `bolupona` |
| Application URL | `bolupona.com` |
| Application startup file | `app.js` |

Press **Create**. At the top of the next page cPanel shows a command that begins with `source`. If its version is not 22, use that number in the commands below. The address shows an error until step 6. That is normal.

## 4. Install the packages

```bash
source ~/nodevenv/bolupona/22/bin/activate && cd ~/bolupona
```

```bash
npm install --omit=dev
```

Do not use `npm ci`, and never upload a `node_modules` folder: cPanel manages it with a link.

## 5. Enter your settings

```bash
npm run configure
```

It asks for the address, the three database values and the Owner's email. It tests the database, writes `.env`, and prints your **first sign-in password. Copy it.** Nothing else shows it again, apart from the `.env` file.

Uploads, backups and logs go in `~/bolupona-storage`, outside the app, so updates never touch them.

## 6. Fill the database and start

```bash
npm run setup
```

```bash
mkdir -p tmp && touch tmp/restart.txt
```

Open `https://bolupona.com/healthz`. It should say the app, database and storage are fine. Then sign in at `https://bolupona.com/admin/login` and choose a new password.

## 7. Scheduled work
**cPanel > Cron Jobs.** Choose **every 5 minutes** and use this command:

```bash
cd ~/bolupona && ~/nodevenv/bolupona/22/bin/node scripts/cron.js >/dev/null 2>&1
```

It sends reminders and queued email, releases unpaid bookings, publishes scheduled pages and makes a daily backup. If your host has no command-line cron, have any scheduler open `https://bolupona.com/cron/run?token=` followed by the `CRON_TOKEN` in `.env`.

## 8. Security certificate
**cPanel > SSL/TLS Status > Run AutoSSL.** Then **Domains** > switch on **Force HTTPS Redirect**. Signing in needs HTTPS.

## 9. Email
Create a mailbox in **Email Accounts**, then run this. It finds the mail server, tests the password and sends a test message before it saves anything.

```bash
npm run email
```

Or do it by hand:

Create a mailbox such as `hello@bolupona.com` in **Email Accounts**. In the site admin open **Settings > Email server** and enter: host `mail.bolupona.com`, port `465`, the full address as user, and its password. Send the test message. In **cPanel > Email Deliverability** repair any SPF or DKIM warning, or messages may land in spam. Until email is set up, messages wait in a queue; they are not lost.

## 10. Payments
Run this in Terminal. It asks for bank details and keys, checks each key with the provider, and prints the webhook address to paste:

```bash
npm run payments
```

Or do it by hand in **Settings > Payments**: switch on what you use, paste its keys, save, then press **Check saved keys**. In the provider's dashboard add the webhook address:

| Provider | Webhook address | Also needed |
|---|---|---|
| Paystack | `https://bolupona.com/webhooks/paystack` | Secret key. Switch on US dollars only if Paystack has approved them for you |
| Flutterwave | `https://bolupona.com/webhooks/flutterwave` | Secret key, and the secret hash you choose |
| Stripe | `https://bolupona.com/webhooks/stripe` | Secret key, and the signing secret. Send `checkout.session.completed` |

Begin with the provider's **test keys** and buy something. Then pay a small real amount, check that the invoice says paid, and refund it.

## 11. Before you tell the world
Work through [CONTENT_TO_CONFIRM.md](CONTENT_TO_CONFIRM.md). Prices, services and legal pages are starting points. **Settings > Site and privacy** has a maintenance switch that hides the site while you work.

---

## Update the site
One command updates the site. It makes a backup when the update touches the database, and goes back to the previous version if the new one does not start.

```bash
bash ~/bolupona/scripts/deploy.sh
```

To have the server do this by itself every 5 minutes, whenever something new is on GitHub:

```bash
bash ~/bolupona/scripts/deploy.sh auto-on
```

It also adds the site's other cron jobs if they are missing, and leaves your own alone. Switch it off with `auto-off`. The history is in `tmp/deploy.log`. With this on, anyone who can push to the branch can change the live site, so protect the GitHub account with two-step sign-in.

### By hand
Make a backup first in **Admin > Backup**. Then:

```bash
source ~/nodevenv/bolupona/22/bin/activate && cd ~/bolupona && git rev-parse --short HEAD
```

Write down the code it prints. It is your way back.

```bash
git pull --ff-only && npm install --omit=dev && npm run setup && touch tmp/restart.txt
```

`npm run setup` only adds what is new. It never overwrites your edits.

If Git says local changes would be overwritten, a file was edited on the server. `git status` names it, `git diff` shows the change. Keep a copy of anything you want, run `git stash`, then repeat the command.

## Go back to the earlier version
Use the code you wrote down in place of `abc1234`.

```bash
git fetch --unshallow; git checkout abc1234 && npm install --omit=dev && touch tmp/restart.txt
```

To return to normal updates: `git checkout claude/quirky-davinci-seemh4`. If the newer version changed the database, also restore the backup you made.

## Backups
A copy of the database is made every day in `~/bolupona-storage/backups`, and seven are kept. **They sit on the same server, so download one regularly** from **Admin > Backup**, together with the media file. Your host's own backups are a good second copy.

To restore, open **phpMyAdmin**, choose the database, press **Import** and select the `.sql.gz` file as it is. Put the media back by extracting it into `~/bolupona-storage`. Keep the same `APP_SECRET`, or saved payment and email passwords cannot be read.

## When something goes wrong
This says what is happening on the server and starts the site if it is down:

```bash
bash scripts/doctor.sh
```


| What you see | What to do |
|---|---|
| **503**, "It works" or the host's own error page | Setup Node.js App > check root `bolupona` and startup file `app.js` > **Restart**. Then read `~/bolupona/stderr.log` and `~/bolupona-storage/logs/error.log`. |
| "Cannot find module" | Packages are missing. Repeat step 4, then restart. |
| "Setting up: the database refused the connection" | The name, user or password in `.env` is wrong, or the user is not added to the database. Run `npm run configure -- --force` before you have real data. Later, edit `.env` by hand so that `APP_SECRET` stays the same. |
| The database refuses only `127.0.0.1` | Set `DB_SOCKET=/var/lib/mysql/mysql.sock` in `.env`. `configure` finds this by itself. |
| Blank page or no styling | Check that `public/build` exists and that the app URL matches `APP_URL` in `.env`. Clear the browser cache. |
| The old website still shows | Rename `index.html` or `index.php` in `public_html`. |
| You sign in and land back on the sign-in page | The site must be opened with `https://`. Repeat step 8. |
| "npm install" stops with "Killed" | The account ran out of memory. Stop the app, run it again, or ask your host for 1 GB. |
| "npm install" stops with "EMFILE: too many open files" | The host allows few open files. Use `npm install --omit=dev --maxsockets=1`, and repeat it if needed. |
| The app starts only when the host attaches it | Some hosts need `APP_EXPORT_ONLY=true` in `.env`. Use it only if support tells you that the app must not listen by itself. |
| Nobody can sign in to the admin | In Terminal: `npm run admin:password`. It prints a new one-time password for the Owner. |
| Emails do not arrive | Admin > Settings > Email server > test. Then check that cron runs, and Email Deliverability. |
| A change does not appear | `touch ~/bolupona/tmp/restart.txt` |

## If you have Application Manager instead
Some hosts offer **Application Manager** in place of Setup Node.js App. Register the app with the domain `bolupona.com`, base URL `/`, path `bolupona`, environment **Production**. Steps 1, 2 and 5 to 11 stay the same, with these differences:

- There is no `source ...activate` command. Each time you open Terminal, use this in its place:

```bash
export PATH=$(ls -d /opt/cpanel/ea-nodejs*/bin | sort -V | tail -1):$PATH; cd ~/bolupona && node -v
```

- It must print `v22` or newer. If not, ask the host to install `ea-nodejs22`.
- An "ensure dependencies" error in Application Manager means the packages are missing. Run `npm install --omit=dev` in Terminal.
- For the cron job, replace `~/nodevenv/bolupona/22/bin/node` with the full path that `command -v node` prints.
- `touch tmp/restart.txt` restarts the app here too.

### No Node.js in Terminal
If Terminal says `node: command not found` and the host will not install it, put the official Node.js 22 in your own folder. It needs a 64-bit Intel or AMD server with glibc 2.28 or newer.

```bash
cd ~ && f=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep 'linux-x64.tar.gz$' | awk '{print $2}') && curl -fLO https://nodejs.org/dist/latest-v22.x/$f && curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep " $f\$" | sha256sum -c - && mkdir -p ~/node22 && tar -xzf $f -C ~/node22 --strip-components=1 && rm $f && ~/node22/bin/node -v
```

```bash
export PATH=~/node22/bin:$PATH; cd ~/bolupona
```

The web server also needs Passenger and its own Node.js. Passenger does not accept a Node.js path in `.htaccess`, so only the host can add these: ask for `ea-nodejs22` and `ea-apache24-mod-passenger`.

This copy does not update itself: repeat the download now and then for security fixes.

### The old site still shows
After `npm run setup`, run this. It tests the app, checks whether the web server can run it, and only then switches the domain over. If the test fails it puts the old site back. Nothing is deleted, and other websites kept in folders inside `public_html` carry on working.

```bash
cd ~/bolupona && bash scripts/go-live.sh
```

To return to the old site: `bash scripts/go-live.sh undo`. If it says there is nothing to put back, the old files never moved: switch the app off in Application Manager instead.

### The host will not install Passenger
This way needs nothing from the host except ordinary PHP. BOLUPONA runs in the background of your own account, and a small PHP file passes visitors to it through a private connection. It is tested before the switch, and the old site comes back if the test fails. Other websites inside `public_html` are left alone.

```bash
cd ~/bolupona && bash scripts/go-live.sh direct
```

Then add the cron job it prints, every minute. It restarts the site if the server stops it:

```bash
bash ~/bolupona/scripts/keep-running.sh >/dev/null 2>&1
```

- Check your host's terms first: some do not allow programs that stay running, and may stop them.
- To restart the site: `touch tmp/restart.txt`, then wait a minute.
- To go back to the old site: `bash scripts/go-live.sh undo`.
- If the page often says "BOLUPONA is starting", the host is stopping the app. Move the site to a server that supports Node.js.

## No Terminal at all
Use the ZIP. In **Setup Node.js App** press **Run NPM Install**, then copy `.env.example` to `.env` in File Manager and fill it in, with a `SETUP_TOKEN` of 16 or more characters and a long random `APP_SECRET`. Restart, open `https://bolupona.com/setup`, and enter the token. That page closes itself for good once it has finished.

## Installing in a subfolder
Use `bolupona.com/studio` as the application URL, and `https://bolupona.com/studio` when `configure` asks for the address.
