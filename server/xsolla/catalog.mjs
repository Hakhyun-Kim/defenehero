// Server-side catalog. The price shown to the player and charged by Xsolla
// lives in Publisher Account; this table is what the server *expects*, so a
// webhook whose SKU or amount does not match is refused instead of granted.
// The same SKUs must be created in Publisher Account (Store > Virtual items).
export const CATALOG = Object.freeze({
  dh_castle_banner_gold: { name: 'Gold castle banner', amount: '0.99', currency: 'USD', permanent: true },
  dh_castle_banner_star: { name: 'Starlight castle banner', amount: '1.99', currency: 'USD', permanent: true },
  dh_champion_cape_sky:  { name: 'Sky champion cape',     amount: '2.99', currency: 'USD', permanent: true },
});

export const isSku = (sku) => Object.prototype.hasOwnProperty.call(CATALOG, sku);

// Device-scoped anonymous player id (the game has no accounts).
export const isUserId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(id);
