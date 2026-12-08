// Server-side payment token (Store API "Create payment token for purchase",
// method 2 in the AI kit's shop-setup skill). The API key never reaches the browser.
//   POST https://store.xsolla.com/api/v3/project/{project_id}/admin/payment/token
//   Basic auth = project_id:api_key; X-User-Ip (or user.country.value) is required, else 422.
// NOTE: written from the docs and the kit; not yet run against a live sandbox project.
import { CATALOG } from './catalog.mjs';

export const payStationUrl = (token, sandbox) =>
  `https://${sandbox ? 'sandbox-secure' : 'secure'}.xsolla.com/paystation4/?token=${encodeURIComponent(token)}`;

export async function createPaymentToken({ projectId, apiKey, sandbox, userId, sku, userIp, language, returnUrl, fetchImpl = fetch }) {
  const body = {
    user: { id: { value: userId }, country: { allow_modify: true } },
    purchase: { items: [{ sku, quantity: 1 }] },
    sandbox: Boolean(sandbox),
    settings: { language: language || 'en', ...(returnUrl ? { return_url: returnUrl } : {}) },
    custom_parameters: { game: 'defenehero', expected_amount: CATALOG[sku].amount },
  };
  const headers = {
    'content-type': 'application/json',
    authorization: 'Basic ' + Buffer.from(`${projectId}:${apiKey}`).toString('base64'),
  };
  if (userIp) headers['x-user-ip'] = userIp;
  const res = await fetchImpl(`https://store.xsolla.com/api/v3/project/${projectId}/admin/payment/token`, {
    method: 'POST', headers, body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const e = new Error(`Xsolla token request failed: ${res.status}`);
    e.status = res.status; e.detail = text.slice(0, 500);
    throw e;
  }
  const json = JSON.parse(text);
  return { token: json.token, orderId: json.order_id };
}
