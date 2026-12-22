// Deploys the rafiq-push worker from GitHub Actions and prints its URL for the site build.
// Needs the CLOUDFLARE_API_TOKEN secret ("Edit Cloudflare Workers" template). Without it, does nothing.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const API = process.env.CF_API || 'https://api.cloudflare.com/client/v4';
const token = process.env.CLOUDFLARE_API_TOKEN;
const out = (url) => { if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=${url}\n`); console.log('url=' + url); };

async function cf(path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok && j.success !== false, j };
}

if (!token) { console.log('No CLOUDFLARE_API_TOKEN secret: skipping the notifications service.'); out(''); process.exit(0); }

const acc = await cf('/accounts?per_page=5');
if (!acc.ok || !acc.j.result?.length) throw new Error('Cannot list Cloudflare accounts: ' + JSON.stringify(acc.j.errors || acc.status));
const accountId = acc.j.result[0].id;

let sub = await cf(`/accounts/${accountId}/workers/subdomain`);
let subdomain = sub.ok ? sub.j.result?.subdomain : '';
if (!subdomain) {
  const want = 'rafiq-' + accountId.slice(0, 8);
  const put = await cf(`/accounts/${accountId}/workers/subdomain`, { method: 'PUT', body: JSON.stringify({ subdomain: want }) });
  if (!put.ok) throw new Error('Cannot create the workers.dev subdomain: ' + JSON.stringify(put.j.errors || put.status));
  subdomain = put.j.result?.subdomain || want;
}

const list = await cf(`/accounts/${accountId}/storage/kv/namespaces?per_page=100`);
let kv = list.ok && list.j.result.find(n => n.title === 'rafiq-push');
if (!kv) {
  const made = await cf(`/accounts/${accountId}/storage/kv/namespaces`, { method: 'POST', body: JSON.stringify({ title: 'rafiq-push' }) });
  if (!made.ok) throw new Error('Cannot create the KV store: ' + JSON.stringify(made.j.errors || made.status));
  kv = made.j.result;
}

const conf = join(here, 'wrangler.generated.toml');
writeFileSync(conf, readFileSync(join(here, 'wrangler.toml'), 'utf8').replace('REPLACE_WITH_KV_ID', kv.id));
if (!process.env.DRY_RUN) {
  execFileSync('npx', ['-y', 'wrangler@4', 'deploy', '--config', conf], { stdio: 'inherit', env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: accountId } });
}
out(`https://rafiq-push.${subdomain}.workers.dev`);
