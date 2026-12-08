// Pokreće API (interni port) i Next.js (javni $PORT) u jednom Render servisu.
const { spawn } = require('child_process');
const path = require('path');

const PORT = process.env.PORT || '3000';
const API_PORT = process.env.API_PORT || '4000';
const env = { ...process.env };

let stopping = false;
function run(name, cmd, args, cwd, extra) {
  const p = spawn(cmd, args, { cwd, env: { ...env, ...extra }, stdio: 'inherit' });
  p.on('exit', (code) => {
    if (stopping) return;
    console.error(`[${name}] završio s kodom ${code}; gasim servis`);
    process.exit(code ?? 1);
  });
  return p;
}

// API se ponovo pokreće sam (5 s, pa do 60 s), a portal radi dalje: kad je baza kratko nedostupna (održavanje na Renderu),
// ne pada cijeli servis s 502, nego samo API vraća grešku dok se baza ne vrati (incident 8. 12. 2026).
let api;
let delay = 5000;
function startApi() {
  const started = Date.now();
  api = spawn('sh', ['-c', 'node dist/seed.js --if-empty && node dist/main.js'], { cwd: path.join(__dirname, '..', 'apps/api'), env: { ...env, PORT: API_PORT }, stdio: 'inherit' });
  api.on('exit', (code) => {
    if (stopping) return;
    if (Date.now() - started > 5 * 60_000) delay = 5000; // radio je duže: kratka pauza
    console.error(JSON.stringify({ level: 'error', msg: `[api] završio s kodom ${code}; novi pokušaj za ${delay / 1000} s`, time: new Date().toISOString() }));
    setTimeout(startApi, delay);
    delay = Math.min(delay * 2, 60_000);
  });
}
startApi();
const web = run('web', 'npx', ['next', 'start', '-p', PORT, '-H', '0.0.0.0'], path.join(__dirname, '..', 'apps/web'), { API_INTERNAL_URL: `http://127.0.0.1:${API_PORT}` });

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { stopping = true; api?.kill(sig); web.kill(sig); process.exit(0); });
