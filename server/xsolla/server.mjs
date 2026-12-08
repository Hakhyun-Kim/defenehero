// Xsolla payment service for DefenseHero (sandbox demo, web only).
//   node --env-file-if-exists=.env server/xsolla/server.mjs
// Env: XSOLLA_PROJECT_ID, XSOLLA_API_KEY, XSOLLA_WEBHOOK_SECRET, XSOLLA_SANDBOX=1, XSOLLA_PORT=8787
// Without PROJECT_ID/API_KEY it runs in MOCK mode: no Xsolla call, no payment;
// "mock pay" signs a fake order_paid with the local secret and replays it through
// the same webhook handler, so fulfilment logic is exercised end to end.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CATALOG, isSku, isUserId } from './catalog.mjs';
import { createRepository } from './repository.mjs';
import { createWebhookHandler, sign } from './webhook.mjs';
import { createPaymentToken, payStationUrl } from './token.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const PORT = Number(env.XSOLLA_PORT || 8787);
const SANDBOX = env.XSOLLA_SANDBOX !== '0';
const MOCK = !(env.XSOLLA_PROJECT_ID && env.XSOLLA_API_KEY);
const SECRET = env.XSOLLA_WEBHOOK_SECRET || (MOCK ? 'mock-secret-not-for-production' : '');
if (!SECRET) throw new Error('XSOLLA_WEBHOOK_SECRET is required outside mock mode');

const repo = createRepository(path.join(here, '.data', 'xsolla.json'));
const handleWebhook = createWebhookHandler({ secret: SECRET, repo });

const readBody = (req) => new Promise((resolve, reject) => {
  const chunks = []; let size = 0;
  req.on('data', (c) => { size += c.length; if (size > 1e6) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => resolve(Buffer.concat(chunks)));
  req.on('error', reject);
});
const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(body == null ? '' : type === 'application/json' ? JSON.stringify(body) : body);
};
const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;

async function checkout(req, res) {
  let input; try { input = JSON.parse((await readBody(req)).toString('utf8')); } catch { return send(res, 400, { error: 'bad json' }); }
  const { userId, sku } = input || {};
  if (!isUserId(userId) || !isSku(sku)) return send(res, 400, { error: 'invalid user or sku' });
  if (CATALOG[sku].permanent && repo.owns(userId, sku)) return send(res, 409, { error: 'already owned' });

  if (MOCK) {
    const orderId = 'mock-' + crypto.randomUUID();
    repo.recordIntent(orderId, { userId, skus: [sku], mock: true });
    return send(res, 200, { mock: true, orderId });
  }
  try {
    const { token, orderId } = await createPaymentToken({
      projectId: env.XSOLLA_PROJECT_ID, apiKey: env.XSOLLA_API_KEY, sandbox: SANDBOX,
      userId, sku, userIp: clientIp(req), language: input.language,
      returnUrl: env.XSOLLA_RETURN_URL,
    });
    // Record before the player pays, so the webhook can be matched to what we sold.
    repo.recordIntent(orderId, { userId, skus: [sku] });
    return send(res, 200, { orderId, url: payStationUrl(token, SANDBOX) });
  } catch (e) {
    console.error('[xsolla] token', e.status, e.detail);
    return send(res, 502, { error: 'token request failed' });
  }
}

// Mock only: build an order_paid shaped like Xsolla's combined-mode payload, sign it, replay it.
async function mockPay(req, res) {
  if (!MOCK) return send(res, 404, { error: 'not found' });
  const { orderId } = JSON.parse((await readBody(req)).toString('utf8') || '{}');
  const intent = repo.intent(orderId);
  if (!intent) return send(res, 404, { error: 'unknown order' });
  const sku = intent.skus[0];
  const raw = JSON.stringify({
    notification_type: 'order_paid',
    items: [{ sku, type: 'virtual_good', quantity: 1, amount: CATALOG[sku].amount }],
    order: { id: orderId, mode: 'sandbox', currency: CATALOG[sku].currency, amount: CATALOG[sku].amount, status: 'paid' },
    user: { external_id: intent.userId },
    billing: { transaction: { id: 'tx-' + orderId } },
  });
  const r = handleWebhook(Buffer.from(raw), { authorization: 'Signature ' + sign(raw, SECRET) });
  return send(res, 200, { webhookStatus: r.status, webhookBody: r.body });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  try {
    if (req.method === 'POST' && url.pathname === '/xsolla/webhooks') {
      const r = handleWebhook(await readBody(req), { authorization: req.headers.authorization });
      console.log('[xsolla] webhook ->', r.status, r.body ? JSON.stringify(r.body) : '');
      return send(res, r.status, r.body);
    }
    if (req.method === 'POST' && url.pathname === '/api/xsolla/checkout') return checkout(req, res);
    if (req.method === 'POST' && url.pathname === '/api/xsolla/mock-pay') return mockPay(req, res);
    if (req.method === 'GET' && url.pathname === '/api/xsolla/entitlements') {
      const user = url.searchParams.get('user');
      if (!isUserId(user)) return send(res, 400, { error: 'invalid user' });
      return send(res, 200, { user, owned: repo.entitlements(user) });
    }
    if (req.method === 'GET' && url.pathname === '/api/xsolla/catalog') {
      return send(res, 200, { mock: MOCK, sandbox: SANDBOX, items: Object.entries(CATALOG).map(([sku, c]) => ({ sku, ...c })) });
    }
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/store')) {
      return send(res, 200, fs.readFileSync(path.join(here, 'public', 'store.html')), 'text/html; charset=utf-8');
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    console.error('[xsolla]', e);
    return send(res, 500, { error: 'internal' });
  }
});

server.listen(PORT, () => {
  console.log(`[xsolla] ${MOCK ? 'MOCK mode (no Xsolla calls, no payment)' : SANDBOX ? 'sandbox' : 'PRODUCTION'} on http://127.0.0.1:${PORT}/store`);
});
