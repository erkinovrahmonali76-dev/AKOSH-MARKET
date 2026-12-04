// Akosh Market serveri (Cloudflare Workers + KV).
// Sozlamalar: KV binding "DB"; maxfiy o'zgaruvchilar ADMIN_PASS, BOT_TOKEN, CHAT_ID.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS" };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const fail = (m, s = 400) => json({ error: m }, s);
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so‘m";
const phoneKey = v => String(v || "").replace(/\D/g, "").slice(-9);
const text = (v, n = 200) => String(v || "").trim().slice(0, n);

async function orders(env) {
  const out = []; let cursor;
  do {
    const l = await env.DB.list({ prefix: "o:", cursor });
    for (const k of l.keys) { const v = await env.DB.get(k.name, "json"); if (v) out.push(v); }
    cursor = l.list_complete ? null : l.cursor;
  } while (cursor);
  return out.sort((a, b) => b.t - a.t);
}

async function quote(env, shop, body) {
  const items = [];
  for (const x of Array.isArray(body.items) ? body.items.slice(0, 50) : []) {
    const p = shop.products.find(p => p.id === x.id), q = Math.floor(+x.q);
    if (!p || !(q >= 1 && q <= 99) || items.some(i => i.id === p.id)) return null;
    items.push({ id: p.id, n: p.n, p: p.p, q });
  }
  if (!items.length) return null;
  const s = shop.settings, mode = s.free || "item";
  const promo = { code: "AKOSH10", sum: 10000, ...s.promo };
  const phone = phoneKey(body.phone);
  const first = phone.length === 9 && !(await env.DB.get("c:" + phone));
  const sub = items.reduce((a, i) => a + i.p * i.q, 0);
  let free = 0;
  if (first && mode === "item") free = Math.min(...items.map(i => i.p));
  if (first && mode === "order") free = sub;
  const promoOk = first && !!promo.code && text(body.promo).toUpperCase() === promo.code.toUpperCase();
  const disc = promoOk ? Math.min(+promo.sum || 0, sub - free) : 0;
  return { items, sub, free, disc, total: sub - free - disc, promoOk };
}

async function telegram(env, method, init) {
  if (!env.BOT_TOKEN || !env.CHAT_ID) return false;
  try { return (await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, init)).ok; }
  catch { return false; }
}
const message = (env, msg) => telegram(env, "sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: env.CHAT_ID, text: msg }) });
function photo(env, dataUrl, caption) {
  const bytes = Uint8Array.from(atob(dataUrl.split(",")[1]), c => c.charCodeAt(0));
  const form = new FormData();
  form.append("chat_id", env.CHAT_ID); form.append("caption", caption);
  form.append("photo", new Blob([bytes], { type: "image/jpeg" }), "chek.jpg");
  return telegram(env, "sendPhoto", { method: "POST", body: form });
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(req.url), path = url.pathname, m = req.method;
    let body = {};
    if (["POST", "PUT", "PATCH"].includes(m)) {
      const raw = await req.text();
      if (raw.length > 8e6) return fail("Ma’lumot juda katta", 413);
      try { body = JSON.parse(raw || "{}") || {}; } catch { return fail("Noto‘g‘ri so‘rov"); }
    }

    if (path.startsWith("/admin/")) {
      if (!env.ADMIN_PASS || req.headers.get("Authorization") !== "Bearer " + encodeURIComponent(env.ADMIN_PASS)) return fail("Parol noto‘g‘ri", 401);
      const id = url.searchParams.get("id") || body.id;
      if (path === "/admin/data" && m === "PUT") {
        if (!Array.isArray(body.products) || !body.settings) return fail("Noto‘g‘ri ma’lumot");
        await env.DB.put("shop", JSON.stringify({ products: body.products, settings: body.settings }));
        return json({ ok: true });
      }
      if (path === "/admin/orders") return json((await orders(env)).map(({ key, ...o }) => o));
      if (path === "/admin/receipt") return json({ receipt: await env.DB.get("r:" + id) || "" });
      if (path === "/admin/test") return (await message(env, "✅ Akosh Market: sinov xabari")) ? json({ ok: true }) : fail("Telegram ishlamadi: BOT_TOKEN, CHAT_ID va botga /start ni tekshiring");
      if (path === "/admin/order") {
        const o = await env.DB.get("o:" + id, "json");
        if (!o) return fail("Buyurtma topilmadi", 404);
        // Bekor qilingan yoki o'chirilgan buyurtma "birinchi buyurtma" hisoblanmaydi
        if (m === "DELETE") {
          await env.DB.delete("o:" + id); await env.DB.delete("r:" + id);
          if (o.st !== 2) await env.DB.delete("c:" + phoneKey(o.p));
        } else if (m === "PATCH") {
          if ([0, 1, 2, 3].includes(body.st)) {
            o.st = body.st;
            if (o.st === 3) await env.DB.delete("c:" + phoneKey(o.p)); else await env.DB.put("c:" + phoneKey(o.p), "1");
          }
          if (["check", "ok", "no", "none"].includes(body.pay)) o.pay = body.pay;
          await env.DB.put("o:" + id, JSON.stringify(o));
        }
        return json({ ok: true });
      }
      return fail("Topilmadi", 404);
    }

    const shop = await env.DB.get("shop", "json");
    if (path === "/data") return json({ shop });
    if (path === "/status") {
      const out = {};
      for (const pair of (url.searchParams.get("k") || "").split(",").slice(0, 20)) {
        const [id, key] = pair.split(".");
        const o = key && await env.DB.get("o:" + id, "json");
        if (o && o.key === key) out[id] = { st: o.st, pay: o.pay };
      }
      return json(out);
    }
    if (!shop) return fail("Do‘kon hali sozlanmagan", 503);
    if (path === "/quote" && m === "POST") {
      const q = await quote(env, shop, body);
      return q ? json(q) : fail("Savatchadagi mahsulot o‘zgargan. Uni qayta qo‘shing.");
    }
    if (path === "/order" && m === "POST") {
      const phone = phoneKey(body.phone);
      const n = text(body.name, 80), r = text(body.region, 40), c = text(body.city, 60), a = text(body.address);
      if (!n || phone.length !== 9 || !r || !c || !a) return fail("Ma’lumotlarni to‘liq kiriting");
      const q = await quote(env, shop, body);
      if (!q) return fail("Savatchadagi mahsulot o‘zgargan. Uni qayta qo‘shing.");
      if (q.total !== body.expected) return fail("Summa o‘zgardi, qayta tekshiring", 409);
      const card = shop.settings.card || {};
      const paid = card.on !== false && !!card.num && q.total > 0;
      const receipt = String(body.receipt || "");
      if (paid && !(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(receipt) && receipt.length < 4e6)) return fail("To‘lov chekini yuklang");
      const id = Date.now().toString(36).slice(-5).toUpperCase() + Math.floor(Math.random() * 90 + 10);
      const key = crypto.randomUUID().replace(/-/g, "");
      const o = { id, key, t: Date.now(), it: q.items.map(i => ({ n: i.n, q: i.q })), total: q.total, free: q.free, disc: q.disc, n, p: text(body.phone, 25), r, c, a, st: 0, paid, pay: paid ? "check" : "none" };
      await env.DB.put("o:" + id, JSON.stringify(o));
      await env.DB.put("c:" + phone, "1");
      if (paid) await env.DB.put("r:" + id, receipt);
      const msg = [`🛒 Yangi buyurtma #${id}`, ...q.items.map(i => `• ${i.n} × ${i.q} = ${fmt(i.p * i.q)}`),
        q.free ? `🎁 Tekin: −${fmt(q.free)}` : "", q.disc ? `🎟️ Chegirma: −${fmt(q.disc)}` : "", `💰 To‘lanadi: ${fmt(q.total)}`,
        `👤 ${n}`, `📞 ${o.p}`, `📍 ${r}, ${c}, ${a}`, paid ? "🧾 Chek keyingi xabarda. Bank ilovasida pul tushganini tekshiring!" : ""].filter(Boolean).join("\n");
      const notified = await message(env, msg.slice(0, 4000));
      if (paid) await photo(env, receipt, "Chek #" + id);
      return json({ id, key, notified });
    }
    return fail("Topilmadi", 404);
  }
};
