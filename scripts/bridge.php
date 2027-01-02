<?php
// Passes a visitor's request to BOLUPONA, for servers where Apache itself may not. Installed by "bash scripts/go-live.sh direct".
set_time_limit(0); ini_set('zlib.output_compression', '0'); while (ob_get_level()) ob_end_clean(); header_remove('X-Powered-By');
$check = preg_match('#^/bolupona-check-\d+(/healthz)$#', $_SERVER['REQUEST_URI'], $m);
$send = ['Expect:', 'X-Forwarded-For: ' . $_SERVER['REMOTE_ADDR'], 'X-Forwarded-Proto: ' . (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http')];
foreach (getallheaders() as $k => $v) if (!preg_match('/^(connection|keep-alive|te|trailer|transfer-encoding|upgrade|expect|content-length|proxy.*|forwarded|x-forwarded-.*|x-real-ip)$/i', $k)) $send[] = "$k: " . (strcasecmp($k, 'content-type') ? $v : str_replace('application/x-bolupona-upload', 'multipart/form-data', $v));
$method = $_SERVER['REQUEST_METHOD']; $c = curl_init('http://localhost' . ($check ? $m[1] : $_SERVER['REQUEST_URI'])); $length = $_SERVER['CONTENT_LENGTH'] ?? '';
curl_setopt_array($c, [CURLOPT_UNIX_SOCKET_PATH => '@SOCKET@', CURLOPT_CUSTOMREQUEST => $method, CURLOPT_PATH_AS_IS => true, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_PROXY => '',
  CURLOPT_HEADERFUNCTION => function ($c, $line) {
    if (preg_match('#^HTTP/\S+ (\d+)#', $line, $m)) http_response_code((int) $m[1]);
    elseif (strpos($line, ':') && !preg_match('/^(connection|keep-alive|transfer-encoding|upgrade)\s*:/i', $line)) header(trim($line), stripos($line, 'set-cookie:') !== 0);
    return strlen($line);
  },
  CURLOPT_WRITEFUNCTION => function ($c, $data) { echo $data; flush(); return connection_aborted() ? 0 : strlen($data); }]);
if ($method === 'HEAD') curl_setopt($c, CURLOPT_NOBODY, true);
elseif ($length !== '' && $length > 0) {
  // .htaccess renames the type of file uploads, or PHP would take the files out before they get here.
  $in = fopen('php://temp/maxmemory:2097152', 'w+b'); $size = stream_copy_to_stream(fopen('php://input', 'rb'), $in); rewind($in);
  if ($size !== (int) $length) { http_response_code(413); header('Content-Type: application/json'); exit(json_encode(['error' => 'This file is larger than the server accepts (' . ini_get('post_max_size') . '). Raise post_max_size in cPanel > MultiPHP INI Editor.'])); }
  curl_setopt_array($c, [CURLOPT_UPLOAD => true, CURLOPT_INFILESIZE => $size, CURLOPT_READFUNCTION => function ($c, $f, $n) use ($in) { return (string) fread($in, $n); }, CURLOPT_CUSTOMREQUEST => $method]);
}
curl_setopt($c, CURLOPT_HTTPHEADER, $send);
// When the app is not running, the first visitor starts it, so the site does not depend on cron. Waits are short, because
// every waiting visitor uses one of the account's few processes.
$app = '@APP@'; $until = microtime(true) + 6; $woken = false;
while (curl_exec($c) === false && !headers_sent() && curl_getinfo($c, CURLINFO_RESPONSE_CODE) == 0) {
  $off = array_map('trim', explode(',', (string) ini_get('disable_functions')));
  if (!$woken && time() - (int) @filemtime("$app/tmp/woken") > 15 && !file_exists("$app/tmp/stopped") && function_exists('exec') && !in_array('exec', $off, true)) { @touch("$app/tmp/woken"); @exec('setsid bash ' . escapeshellarg("$app/scripts/keep-running.sh") . ' visitor > /dev/null 2>&1 < /dev/null &'); }
  $woken = true; if (microtime(true) > $until) { http_response_code(503); header('Retry-After: 20'); header('Refresh: 8'); header('Content-Type: text/plain; charset=utf-8'); echo 'BOLUPONA is starting. This page will refresh by itself.'; break; }
  usleep(500000); if (isset($in)) rewind($in);
}
