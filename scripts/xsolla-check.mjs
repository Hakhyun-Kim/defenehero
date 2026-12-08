// Replays Xsolla webhook cases through the real handler (no network, no server).
//   npm run xsolla:check
import assert from 'node:assert/strict';
import { createRepository } from '../server/xsolla/repository.mjs';
import { createWebhookHandler, sign } from '../server/xsolla/webhook.mjs';

const SECRET = 'test-secret';
let passed = 0;
const fresh = () => {
  const repo = createRepository(null);
  return { repo, handle: createWebhookHandler({ secret: SECRET, repo }) };
};
const call = (handle, obj, { secret = SECRET, tamper = false } = {}) => {
  const raw = JSON.stringify(obj);
  const body = tamper ? raw.replace('"paid"', '"pAid"') : raw;
  return handle(Buffer.from(body), { authorization: 'Signature ' + sign(raw, secret) });
};
const t = (name, fn) => { fn(); passed++; console.log('ok', name); };

// Shape follows Xsolla's combined-mode order_paid (xsolla-ai-kit webhooks-impl fixture).
const paid = (o = {}) => ({
  notification_type: 'order_paid',
  items: [{ sku: o.sku || 'dh_castle_banner_gold', type: 'virtual_good', quantity: 1, amount: o.amount || '0.9900' }],
  order: { id: o.orderId ?? 1001, mode: 'sandbox', currency: o.currency || 'USD', amount: o.amount || '0.9900', status: 'paid' },
  user: { external_id: o.user || 'u_player0001' },
  billing: { transaction: { id: o.tx ?? 9001 } },
});

t('bad signature -> 400 INVALID_SIGNATURE, nothing granted', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  assert.equal(call(handle, paid(), { secret: 'wrong' }).body.error.code, 'INVALID_SIGNATURE');
  assert.equal(call(handle, paid(), { tamper: true }).status, 400);
  assert.deepEqual(repo.entitlements('u_player0001'), []);
});

t('user_validation accepts a device id, rejects garbage', () => {
  const { handle } = fresh();
  assert.equal(call(handle, { notification_type: 'user_validation', user: { id: 'u_player0001' } }).status, 204);
  assert.equal(call(handle, { notification_type: 'user_validation', user: { id: '../x' } }).body.error.code, 'INVALID_USER');
});

t('order_paid with matching intent grants once; replay is idempotent', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  assert.equal(call(handle, paid()).status, 204);
  assert.deepEqual(repo.entitlements('u_player0001'), ['dh_castle_banner_gold']);
  const again = call(handle, paid());
  assert.equal(again.status, 200); assert.equal(again.body.duplicate, true);
  assert.equal(repo.ledger().filter((l) => l.type === 'grant').length, 1);
});

t('unknown order (no token minted by us) -> INCORRECT_INVOICE', () => {
  const { repo, handle } = fresh();
  assert.equal(call(handle, paid({ orderId: 4242 })).body.error.code, 'INCORRECT_INVOICE');
  assert.deepEqual(repo.entitlements('u_player0001'), []);
});

t('different user than the intent -> INVALID_USER', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  assert.equal(call(handle, paid({ user: 'u_someoneelse' })).body.error.code, 'INVALID_USER');
});

t('SKU not in the intent -> INVALID_PARAMETER', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  assert.equal(call(handle, paid({ sku: 'dh_champion_cape_sky', amount: '2.99' })).body.error.code, 'INVALID_PARAMETER');
});

t('wrong amount in catalog currency -> INCORRECT_AMOUNT; other currency is left to Xsolla', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  assert.equal(call(handle, paid({ amount: '0.01' })).body.error.code, 'INCORRECT_AMOUNT');
  assert.equal(call(handle, paid({ amount: '1400', currency: 'KRW', tx: 9002 })).status, 204);
});

t('order_canceled revokes; a late order_paid after cancel is ignored', () => {
  const { repo, handle } = fresh();
  repo.recordIntent(1001, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  call(handle, paid());
  const c = call(handle, { notification_type: 'order_canceled', order: { id: 1001 }, user: { external_id: 'u_player0001' } });
  assert.deepEqual(c.body.revoked, ['dh_castle_banner_gold']);
  assert.deepEqual(repo.entitlements('u_player0001'), []);
  repo.recordIntent(1002, { userId: 'u_player0001', skus: ['dh_castle_banner_gold'] });
  call(handle, { notification_type: 'order_canceled', order: { id: 1002 }, user: { external_id: 'u_player0001' } });
  const late = call(handle, paid({ orderId: 1002, tx: 9100 }));
  assert.equal(late.body.ignored, 'canceled');
  assert.deepEqual(repo.entitlements('u_player0001'), []);
});

t('separate-mode payment/refund are recorded, never grant', () => {
  const { repo, handle } = fresh();
  assert.equal(call(handle, { notification_type: 'payment', transaction: { id: 77 }, user: { id: 'u_player0001' } }).status, 204);
  assert.equal(call(handle, { notification_type: 'refund', transaction: { id: 77 }, user: { id: 'u_player0001' } }).status, 204);
  assert.deepEqual(repo.entitlements('u_player0001'), []);
});

t('unknown notification type is acked so the queue keeps flowing', () => {
  const { handle } = fresh();
  assert.equal(call(handle, { notification_type: 'something_new' }).status, 204);
});

console.log(`\nxsolla:check ${passed} cases passed`);
