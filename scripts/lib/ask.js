// Questions in the Terminal. Passwords stay hidden while they are typed.
const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY }); const lines = []; const waiting = []; let ended = false; let hide = false; const write = rl._writeToOutput?.bind(rl); if (write) rl._writeToOutput = (s) => write(hide && !/[\r\n]/.test(s) ? '' : s);
rl.on('line', (l) => (waiting.length ? waiting.shift()(l) : lines.push(l))); rl.on('close', () => { ended = true; waiting.splice(0).forEach((f) => f(null)); });
const ask = async (q, def = '', secret = false) => { process.stdout.write(`${q}${def ? ` [${def}]` : ''}: `); hide = secret; const a = lines.length ? lines.shift() : ended ? null : await new Promise((ok) => waiting.push(ok)); hide = false; if (secret) process.stdout.write('\n'); if (a === null) throw new Error('Stopped. Nothing was saved.'); return a.trim() || def; };
const until = async (q, def, ok, why, secret) => { for (;;) { const a = await ask(q, def, secret); if (ok(a)) return a; console.log(`  ${why}`); } };
module.exports = { ask, until, close: () => rl.close() };
