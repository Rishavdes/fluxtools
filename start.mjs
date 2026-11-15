#!/usr/bin/env node
/** Local convenience launcher only. Does not change production routes or install packages. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node start.mjs [--with-litellm] [--check]\nDefault: frontend5174 + Python backend8000 + Node utility5000.\n--with-litellm adds configured LiteLLM4000. --check runs preflight only.');
  process.exit(0);
}
if (args.some(a => !['--with-litellm', '--check'].includes(a))) {
  console.error('Unknown option. Use node start.mjs --help'); process.exit(1);
}
const windows = process.platform === 'win32';
const backend = join(root, 'copilot-bridge', 'server');
const candidates = ['.venv', 'venv'].flatMap(v => [join(root,v,windows?'Scripts/python.exe':'bin/python'),join(backend,v,windows?'Scripts/python.exe':'bin/python')]);
const python = process.env.FLUXTOOLS_PYTHON || candidates.find(existsSync) || (windows ? 'python' : 'python3');
function fail(message) { console.error(`\n[FluxTools] ${message}`); process.exit(1); }
for (const file of ['node_modules/vite/bin/vite.js','copilot-bridge/server/main.py','server/server.js']) {
  if (!existsSync(join(root,file))) fail(`Missing ${file}. Run from a complete project with npm dependencies installed; see README.md.`);
}
const modules = 'import fastapi, uvicorn, sqlalchemy.ext.asyncio, aiosqlite, bcrypt, jose, httpx, dotenv, cryptography, slowapi';
if (spawnSync(python,['-c',modules],{stdio:'ignore'}).status !== 0) {
  fail('Python/backend dependencies unavailable. Activate your virtual environment and install copilot-bridge/server/requirements.txt. Set FLUXTOOLS_PYTHON to a Python executable path if necessary.');
}
const bootstrap = `import os,runpy\nfrom dotenv import load_dotenv\nload_dotenv(${JSON.stringify(join(root,'copilot-bridge','.env'))})\nload_dotenv(${JSON.stringify(join(root,'.env'))})\nload_dotenv(${JSON.stringify(join(backend,'.env'))})\nif not os.getenv('JWT_SECRET') or not os.getenv('ENCRYPTION_KEY'):\n raise SystemExit('Set your own persistent JWT_SECRET and ENCRYPTION_KEY in copilot-bridge/.env before startup. Do not use production credentials.')\nrunpy.run_path('main.py',run_name='__main__')`;
const environment = {...process.env, FRONTEND_URL:process.env.FRONTEND_URL || 'http://localhost:5174', LITELLM_URL:process.env.LITELLM_URL || 'http://127.0.0.1:4000'};
const services = [
  {name:'Backend',port:8000,command:python,args:['-u','-c',bootstrap],cwd:backend},
  {name:'Utilities',port:5000,command:process.execPath,args:[join(root,'server/server.js')],cwd:root},
  {name:'Frontend',port:5174,command:process.execPath,args:[join(root,'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port','5174','--strictPort'],cwd:root},
];
if (args.includes('--with-litellm')) {
  const cli = join(dirname(python), windows ? 'litellm.exe' : 'litellm');
  if (!existsSync(cli)) fail('LiteLLM executable not found beside the selected Python. Install its proxy dependencies in that environment.');
  if (!existsSync(join(root,'litellm_config.yaml'))) fail('Missing litellm_config.yaml. Configure it with your own authorized providers first.');
  services.push({name:'LiteLLM',port:4000,command:cli,args:['--config',join(root,'litellm_config.yaml'),'--port','4000','--host','127.0.0.1'],cwd:root});
}
for (const service of services) {
  const free = await new Promise(resolve => {
    const probe = net.createServer();
    probe.once('error',()=>resolve(false));
    probe.listen(service.port,'127.0.0.1',()=>probe.close(()=>resolve(true)));
  });
  if (!free) fail(`${service.name} port ${service.port} is unavailable. Stop only the process you recognize, then retry. Linux/macOS: lsof -nP -iTCP:${service.port} -sTCP:LISTEN ; Windows: netstat -ano | findstr :${service.port}. Ports are not silently changed.`);
}
if (args.includes('--check')) { console.log('[FluxTools] Required files, Python imports and requested loopback ports checked. Provider configuration, Node engine compatibility and full service startup are NOT verified by this check.'); process.exit(0); }
const children=[];
let stopping=false;
function stop(code) {
  if (stopping) return;
  stopping=true;
  console.log('\n[FluxTools] Stopping this launcher\'s services…');
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (windows) spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});
      else process.kill(-child.pid,'SIGTERM');
    } catch {}
  }
  setTimeout(()=>{
    if (!windows) for (const child of children) { try { process.kill(-child.pid,'SIGKILL'); } catch {} }
    process.exit(code);
  },1500);
}
process.on('SIGINT',()=>stop(0)); process.on('SIGTERM',()=>stop(0));
for (const service of services) {
  const child=spawn(service.command,service.args,{cwd:service.cwd,env:environment,stdio:['ignore','pipe','pipe'],detached:!windows});
  children.push(child);
  const redact = chunk => chunk.toString().replace(/(Bearer\s+)[^\s"']+/gi,'$1[redacted]');
  child.stdout.on('data',chunk=>process.stdout.write(`[${service.name}] ${redact(chunk)}`));
  child.stderr.on('data',chunk=>process.stderr.write(`[${service.name}] ${redact(chunk)}`));
  child.on('error',()=>{ console.error(`[${service.name}] Could not start executable; check installation.`);stop(1); });
  child.on('exit',code=>{ if(!stopping){console.error(`[${service.name}] Exited (${code ?? 'signal'}). Other services will stop.`);stop(1);} });
}
console.log('[FluxTools] Starting services. Open http://localhost:5174 after the frontend reports ready. Ctrl+C stops these services. Backend logs may contain sensitive data: do not publish them.');
