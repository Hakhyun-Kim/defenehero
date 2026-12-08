// Tiny JSON-file repository. Good enough for a sandbox demo; a real backend
// would use a DB with a unique constraint on the transaction id.
import fs from 'node:fs';
import path from 'node:path';

const empty = () => ({ intents: {}, processed: {}, grants: {}, canceled: {}, ledger: [] });

export function createRepository(file) {
  let db = empty();
  if (file && fs.existsSync(file)) {
    try { db = { ...empty(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { db = empty(); }
  }
  const save = () => {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, file); // atomic swap so a crash never leaves half a file
  };
  return {
    recordIntent(orderId, intent) { db.intents[String(orderId)] = { ...intent, at: new Date().toISOString() }; save(); },
    intent(orderId) { return db.intents[String(orderId)] || null; },
    isProcessed(key) { return Boolean(db.processed[key]); },
    isCanceled(orderId) { return Boolean(db.canceled[String(orderId)]); },
    owns(userId, sku) { return Boolean(db.grants[userId]?.[sku]); },
    entitlements(userId) { return Object.keys(db.grants[userId] || {}); },
    // One call per webhook so grant + processed mark land in the same write.
    grant(key, userId, skus, orderId) {
      db.processed[key] = { type: 'order_paid', orderId: String(orderId), at: new Date().toISOString() };
      db.grants[userId] ||= {};
      for (const sku of skus) db.grants[userId][sku] = { orderId: String(orderId) };
      db.ledger.push({ type: 'grant', key, userId, skus, orderId: String(orderId) });
      save();
    },
    revoke(key, userId, orderId) {
      db.processed[key] = { type: 'order_canceled', orderId: String(orderId), at: new Date().toISOString() };
      db.canceled[String(orderId)] = true;
      const owned = db.grants[userId] || {};
      const revoked = [];
      for (const [sku, g] of Object.entries(owned)) {
        if (g.orderId === String(orderId)) { delete owned[sku]; revoked.push(sku); }
      }
      db.ledger.push({ type: 'revoke', key, userId, skus: revoked, orderId: String(orderId) });
      save();
      return revoked;
    },
    record(type, key, detail) {
      db.processed[key] = { type, at: new Date().toISOString() };
      db.ledger.push({ type, key, ...detail });
      save();
    },
    ledger() { return db.ledger.slice(); },
  };
}
