# Xsolla sandbox store (payment branch)

A light, separate payment service that sells three permanent cosmetics through
**Xsolla Pay Station** and grants them only from a **signed `order_paid` webhook**.
The game itself is untouched: no engine, UI or balance change, and nothing here
ships in the Android app (kids app, store-declared "no purchases").

Built with Claude Code following Xsolla's own agent skills
([xsolla/xsolla-ai-kit](https://github.com/xsolla/xsolla-ai-kit), MIT):
`shop-setup` (token method 2), `catalog-design` (Pay Station URL), `webhooks-impl`
(signature, responses, idempotency, retries).

## Run

```bash
npm run xsolla:check   # 10 webhook cases, no network
npm run xsolla:serve   # http://127.0.0.1:8787/store
```

No env vars → **mock mode**: no Xsolla call, no payment. "Buy" creates a local
order, signs an `order_paid` shaped like Xsolla's combined-mode payload, and
replays it through the same handler.

Sandbox mode needs a Publisher Account project (`.env`, never committed):

```
XSOLLA_PROJECT_ID=...
XSOLLA_API_KEY=...            # server only
XSOLLA_WEBHOOK_SECRET=...     # Project > Webhooks
XSOLLA_SANDBOX=1
XSOLLA_RETURN_URL=http://127.0.0.1:8787/store
```

Create the SKUs in `catalog.mjs` as virtual items in Publisher Account, and point
the webhook URL at `https://<tunnel>/xsolla/webhooks`.

## Flow

```mermaid
sequenceDiagram
    participant B as Browser (store.html)
    participant S as Payment service
    participant X as Xsolla
    B->>S: POST /api/xsolla/checkout {userId, sku}
    S->>X: POST /v3/project/{id}/admin/payment/token (Basic auth, X-User-Ip)
    X-->>S: {token, order_id}
    S->>S: record intent (order_id -> user, sku)
    S-->>B: Pay Station URL (sandbox-secure)
    B->>X: pay in Pay Station
    X->>S: user_validation, then order_paid (Signature sha1(body+secret))
    S->>S: verify, match intent, grant once
    B->>S: GET /api/xsolla/entitlements (poll)
```

## Design decisions

| Decision | Why |
|---|---|
| Token minted on the server (method 2) | API key never in the browser; server records what it sold before the player pays |
| `sha1(rawBody + secret)`, constant-time compare, raw bytes | Xsolla's scheme is plain SHA-1 with the secret appended, not HMAC; re-serialised JSON breaks it |
| Grant only if the order matches a recorded intent (user + SKU) | A valid signature proves Xsolla sent it, not that it is for this player and item |
| Amount check only in the catalog currency | Pay Station may localise currency; then Xsolla's catalog is the authority |
| Idempotent on the transaction id | Webhooks are at-least-once and retried for up to 12h |
| `400` + code for permanent errors, `500` only for transient | `5xx` makes Xsolla retry; a permanent error retried for 12h only stalls the queue |
| Cancel wins over a late `order_paid` | Never grant an order that was already canceled |
| `payment` / `refund` recorded, never grant | In separate mode they arrive next to `order_*`; granting on both would double-deliver |
| Entitlements polled, not trusted from the return page | The return URL can be opened without paying |

## Not done yet

- **Not run against a live Xsolla sandbox project** (no account in this repo). The
  token request body follows the docs and the kit; expect to adjust it on the first real call.
- No IP allowlist for webhooks; JSON file storage instead of a DB with a unique constraint.
- Not wired into the game's closet or HUD.
