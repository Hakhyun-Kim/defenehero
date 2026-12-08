// Xsolla webhook handler as a pure function: (rawBody, headers) -> { status, body }.
// Kept free of node:http so scripts/xsolla-check.mjs can replay cases directly.
//
// Rules follow Xsolla's webhooks guide (xsolla/xsolla-ai-kit, skill webhooks-impl):
// - signature = sha1(rawBody + secret), header "Authorization: Signature <hex>"
//   (plain SHA-1 with the secret appended, not an HMAC), constant-time compare
// - 400 + error code for permanent problems (no retry), 5xx only for transient
// - grant on order_paid, revoke on order_canceled; payment/refund are records only
// - idempotent on the transaction id (at-least-once delivery)
import crypto from 'node:crypto';
import { CATALOG, isSku, isUserId } from './catalog.mjs';

const err = (code, message) => ({ status: 400, body: { error: { code, message } } });
const ok = (extra) => ({ status: extra ? 200 : 204, body: extra || null });

export function verifySignature(rawBody, authorization, secret) {
  if (!secret) return false;
  const provided = String(authorization || '').replace(/^Signature\s+/i, '').trim().toLowerCase();
  const expected = crypto.createHash('sha1')
    .update(Buffer.concat([Buffer.from(rawBody), Buffer.from(secret, 'utf8')]))
    .digest('hex');
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const sign = (rawBody, secret) =>
  crypto.createHash('sha1').update(Buffer.concat([Buffer.from(rawBody), Buffer.from(secret, 'utf8')])).digest('hex');

// Field locations differ between combined (order_paid) and separate (payment) modes.
const txId = (e) => e.billing?.transaction?.id ?? e.transaction?.id ?? null;
const userOf = (e) => e.user?.external_id ?? e.user?.id ?? null;

export function createWebhookHandler({ secret, repo }) {
  return function handle(rawBody, headers = {}) {
    if (!verifySignature(rawBody, headers.authorization, secret)) {
      return err('INVALID_SIGNATURE', 'Invalid signature');
    }
    let e;
    try { e = JSON.parse(Buffer.from(rawBody).toString('utf8')); } catch { return err('INVALID_PARAMETER', 'Body is not JSON'); }

    try {
      switch (e.notification_type) {
        case 'user_validation':
          // Not retried by Xsolla if it fails, so keep it simple and deterministic.
          return isUserId(e.user?.id) ? ok() : err('INVALID_USER', 'Invalid user');

        case 'order_paid': {
          const orderId = e.order?.id;
          const key = `order_paid:${txId(e) ?? orderId}`;
          if (orderId == null) return err('INVALID_PARAMETER', 'Missing order id');
          if (repo.isProcessed(key)) return ok({ duplicate: true });
          // A cancel that arrived first wins: never grant a canceled order late.
          if (repo.isCanceled(orderId)) { repo.record('ignored_after_cancel', key, { orderId: String(orderId) }); return ok({ ignored: 'canceled' }); }

          const user = userOf(e);
          const items = Array.isArray(e.items) ? e.items : [];
          if (!isUserId(user)) return err('INVALID_USER', 'Invalid user');
          if (!items.length) return err('INVALID_PARAMETER', 'No items');

          // The order must be one this server created a token for, for this user and these SKUs.
          const intent = repo.intent(orderId);
          if (!intent) return err('INCORRECT_INVOICE', 'Unknown order');
          if (intent.userId !== user) return err('INVALID_USER', 'User does not match order');

          for (const it of items) {
            if (!isSku(it.sku) || !intent.skus.includes(it.sku)) return err('INVALID_PARAMETER', `Unexpected SKU ${it.sku}`);
            const c = CATALOG[it.sku];
            // Compare only when the order is in the catalog currency; Pay Station may
            // localize the currency, in which case Xsolla's own catalog is the authority.
            // Items here are permanent, so quantity is always 1 and the line amount is the price.
            if (e.order?.currency === c.currency && Math.round(Number(it.amount) * 100) !== Math.round(Number(c.amount) * 100)) {
              return err('INCORRECT_AMOUNT', `Amount mismatch for ${it.sku}`);
            }
          }
          repo.grant(key, user, items.map((it) => it.sku), orderId);
          return ok();
        }

        case 'order_canceled': {
          const orderId = e.order?.id;
          if (orderId == null) return err('INVALID_PARAMETER', 'Missing order id');
          const key = `order_canceled:${orderId}`;
          if (repo.isProcessed(key)) return ok({ duplicate: true });
          const revoked = repo.revoke(key, userOf(e) || repo.intent(orderId)?.userId || '', orderId);
          return ok({ revoked });
        }

        case 'payment':
        case 'refund': {
          // Separate-mode financial records only; items move on order_* events.
          const key = `${e.notification_type}:${txId(e)}`;
          if (!repo.isProcessed(key)) repo.record(e.notification_type, key, { tx: String(txId(e)) });
          return ok();
        }

        default:
          return ok(); // ack unknown types so Xsolla's sequential queue keeps flowing
      }
    } catch (ex) {
      return { status: 500, body: { error: { code: 'INTERNAL', message: 'Temporary failure' } } };
    }
  };
}
