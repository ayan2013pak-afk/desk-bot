// Checks Gumroad license keys. Env vars: ADMIN_KEY, GUMROAD_MEMORY, GUMROAD_EMOTES, GUMROAD_ACC (product IDs)
const reply = items => ({ statusCode: 200, body: JSON.stringify({ items }) });
exports.handler = async event => {
  let key = '';
  try { key = String(JSON.parse(event.body).key).trim().slice(0, 100); } catch {}
  if (!key) return reply([]);
  if (key === process.env.ADMIN_KEY) return reply(['memory', 'emotes', 'acc']);
  for (const [item, id] of [['memory', process.env.GUMROAD_MEMORY], ['emotes', process.env.GUMROAD_EMOTES], ['acc', process.env.GUMROAD_ACC]]) {
    if (!id) continue;
    const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST', body: new URLSearchParams({ product_id: id, license_key: key })
    });
    const d = await r.json().catch(() => ({}));
    if (d.success && !d.purchase.refunded && !d.purchase.chargebacked) return reply([item]);
  }
  return reply([]);
};
