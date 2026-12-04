/* Akosh Market qo'shimchasi: mahsulotlar, to'lov, aksiya, admin panel, Telegram.
   index.html oxirida </body> dan oldin ulanadi. */
const AKOSH_API = "https://workekekeke.erkinovrahmonali76.workers.dev"; // Server manzili, masalan "https://akosh.sizning-nom.workers.dev" (oxirida / bo'lmasin)
const AKOSH_TG = "akramovx7";

(() => {
"use strict";
const DEF = {
  card: { on: true, num: "", owner: "", bank: "", note: "To‘lovni o‘tkazib, chek rasmini yuklang." },
  free: "item", // item = 1 ta eng arzon mahsulot tekin, order = butun buyurtma tekin, off
  promo: { code: "AKOSH10", sum: 10000 },
  text: {
    top: "", title: "Akosh Market", sub: "Siz izlagan hamma narsa bir joyda!",
    about: "Akosh Market — O‘zbekiston bo‘ylab xaridorlar uchun online do‘kon.",
    payment: "Buyurtma berishdan oldin ko‘rsatilgan kartaga to‘lov qiling va chek rasmini yuklang.",
    terms: "Buyurtmada to‘g‘ri ma’lumot kiritishga rozilik bildirasiz. Narx va mavjudlik o‘zgarishi mumkin."
  }
};
const settings = () => {
  const s = g("set", {});
  return { ...s, card: { ...DEF.card, ...s.card }, free: s.free || DEF.free,
    promo: { ...DEF.promo, ...s.promo }, text: { ...DEF.text, ...s.text },
    cats: s.cats && s.cats.length ? s.cats : DEF.cats };
};
DEF.cats = CATS.map(c => [...c]);

/* ---------- Yangi mahsulotlar (narxlar taxminiy) ---------- */
const art = (emoji, a, b) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="130" fill="#fff" opacity=".55"/><text x="200" y="255" font-size="150" text-anchor="middle">${emoji}</text></svg>`);
const NEW = [
  [101,"Simsiz quloqchin","Elektronika",89000,119000,"🎧","#dbe4ff","#bac8ff","Bluetooth quloqchin, quvvatlash g‘ilofi bilan."],
  [102,"Bluetooth kolonka","Elektronika",75000,95000,"🔊","#ffe3e3","#ffc9c9","Ixcham ko‘chma kolonka."],
  [103,"Power bank 10000 mAh","Telefonlar",95000,120000,"🔋","#d3f9d8","#b2f2bb","Telefonni yo‘lda quvvatlash uchun."],
  [104,"Type-C quvvatlash kabeli","Telefonlar",15000,22000,"🔌","#fff3bf","#ffec99","Mustahkam kabel, 1 metr."],
  [105,"Telefon ushlagich","Telefonlar",25000,0,"📱","#e5dbff","#d0bfff","Stol uchun sozlanadigan ushlagich."],
  [106,"Erkaklar futbolkasi","Kiyim-kechak",55000,70000,"👕","#c5f6fa","#99e9f2","Paxta matoli kundalik futbolka."],
  [107,"Xudi (kapyushonli)","Kiyim-kechak",145000,180000,"🧥","#ffe8cc","#ffd8a8","Issiq va qulay xudi."],
  [108,"Yengil krossovka","Oyoq kiyim",189000,240000,"👟","#dbe4ff","#bac8ff","Kundalik yurish uchun yengil krossovka."],
  [109,"Elektr choynak","Uy-ro‘zg‘or",99000,125000,"🫖","#d3f9d8","#b2f2bb","1,7 litrli elektr choynak."],
  [110,"LED stol chirog‘i","Uy-ro‘zg‘or",65000,0,"💡","#fff3bf","#ffec99","Dars va ish uchun stol chirog‘i."],
  [111,"Aqlli soat","Aksessuarlar",159000,210000,"⌚","#e5dbff","#d0bfff","Vaqt, qadam va bildirishnomalar."],
  [112,"Shahar ryukzagi","Aksessuarlar",119000,150000,"🎒","#ffe3e3","#ffc9c9","Noutbuk bo‘limi bor ryukzak."],
  [113,"Futbol to‘pi","Sport",85000,0,"⚽","#d3f9d8","#b2f2bb","5-o‘lchamli futbol to‘pi."],
  [114,"Sport shishasi","Sport",30000,40000,"🥤","#c5f6fa","#99e9f2","Mashg‘ulot uchun suv idishi."],
  [115,"Soch fen","Go‘zallik",110000,140000,"💇","#ffdeeb","#fcc2d7","Ikki tezlikli fen."],
  [116,"Konstruktor to‘plami","Bolalar uchun",70000,90000,"🧱","#ffe8cc","#ffd8a8","Bolalar uchun rivojlantiruvchi o‘yinchoq."],
  [117,"Sovg‘a qutisi","Boshqa mahsulotlar",20000,0,"🎁","#ffdeeb","#fcc2d7","Sovg‘ani chiroyli qadoqlash uchun."]
].map(([id,n,c,p,o,e,a,b,d]) => ({ id, n, c, p, o, r: 0, d, i: art(e, a, b) }));
NEW.forEach(x => { if (!SEED.some(p => p.id === x.id)) SEED.push(x); });
if (!AKOSH_API && !g("plus1", false)) {
  const cur = prods();
  if (cur !== SEED) sv("pr", [...cur, ...NEW.filter(x => !cur.some(p => p.id === x.id))]);
  sv("plus1", true);
}

/* ---------- Server bilan ishlash ---------- */
let pass = "";
try { pass = sessionStorage.getItem("am_pass") || ""; } catch (e) {}
async function api(path, method = "GET", body) {
  const h = { "Content-Type": "application/json" };
  if (pass && path.startsWith("/admin")) h.Authorization = "Bearer " + encodeURIComponent(pass);
  const r = await fetch(AKOSH_API + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || "Server xatosi"), { status: r.status, data: j });
  return j;
}
let published = false;
function useShop(shop) { if (!shop) return; published = true; M.pr = shop.products; M.set = shop.settings; }
async function saveShop(products, set) {
  if (AKOSH_API) {
    try { await api("/admin/data", "PUT", { products, settings: set }); }
    catch (e) { toast(e.message); return false; }
    useShop({ products, settings: set });
  } else { sv("pr", products); sv("set", set); }
  applyUI();
  return true;
}

/* ---------- Sayt matnlari va kategoriyalar ---------- */
function applyUI() {
  const s = settings();
  CATS.length = 0; s.cats.forEach(c => CATS.push([...c]));
  const link = c => `<a class="ct" data-k="${esc(c[0])}" href="#/c/${encodeURIComponent(c[0])}"><i>${esc(c[1])}</i><span>${esc(c[0])}</span></a>`;
  $("cats").innerHTML = link(["Hammasi", "🛍️"]) + CATS.map(link).join("");
  $("cmi").innerHTML = CATS.map(c => `<a href="#/c/${encodeURIComponent(c[0])}">${esc(c[1])} ${esc(c[0])}</a>`).join("");
  document.querySelector(".tb").textContent = s.text.top ||
    ["🚚 2 kunda yetkazamiz", offerText(s), s.promo.code && `🎟️ ${s.promo.code}: −${fmt(s.promo.sum)}`].filter(Boolean).join("  ·  ");
}
const offerText = s => s.free === "item" ? "🎁 Birinchi buyurtmada 1 ta mahsulot tekin"
  : s.free === "order" ? "🎁 Birinchi buyurtma tekin" : "";

const baseRoute = route;
route = function (keep) {
  baseRoute(keep);
  const s = settings();
  document.querySelectorAll(".rt").forEach(e => { if (e.textContent.trim() === "⭐ 0") e.textContent = "🆕 Yangi"; });
  const h = document.querySelector(".hero h1");
  if (h) { h.textContent = s.text.title; document.querySelector(".hero p").textContent = s.text.sub; }
  const perk = document.querySelectorAll(".perks div")[2];
  if (perk) perk.innerHTML = `🎁 <b>Aksiya</b><span>${esc(offerText(s) || (s.promo.code + ": −" + fmt(s.promo.sum)))}</span>`;
  const bx = document.querySelectorAll(".pp .bx div")[2];
  if (bx) bx.textContent = offerText(s) || `🎟️ ${s.promo.code} promokodi: −${fmt(s.promo.sum)}`;
};

const baseInfo = infv;
infv = function (k) {
  if (!["about", "payment", "terms"].includes(k)) return baseInfo(k);
  const title = { about: "Biz haqimizda", payment: "To‘lov", terms: "Foydalanish shartlari" }[k];
  return `<section class="w"><div class="sh"><h2>${title}</h2></div><div class="card"><span style="white-space:pre-line">${esc(settings().text[k])}</span></div></section>`;
};

/* ---------- Savatcha, to'lov, buyurtma ---------- */
let code = "", quote = null, receipt = "", seq = 0, busy = false;
const digits = v => String(v).replace(/\D/g, "").slice(-9);
const cartItems = () => { const c = g("cart", {}); return prods().filter(p => c[p.id]).map(p => ({ p, q: c[p.id] })); };

function localQuote(phone) {
  const s = settings(), it = cartItems();
  const sub = it.reduce((a, x) => a + x.p.p * x.q, 0);
  const first = !g("ord", []).some(o => o.st !== 3);
  let free = 0;
  if (first && it.length && s.free === "item") free = Math.min(...it.map(x => x.p.p));
  if (first && s.free === "order") free = sub;
  const promoOk = first && s.promo.code && code === s.promo.code.toUpperCase();
  const disc = promoOk ? Math.min(+s.promo.sum || 0, sub - free) : 0;
  return { sub, free, disc, total: sub - free - disc, promoOk: !!promoOk };
}

async function refresh() {
  const n = ++seq, phone = $("ph") ? $("ph").value : "";
  quote = null;
  let q;
  try {
    q = AKOSH_API
      ? await api("/quote", "POST", { items: cartItems().map(x => ({ id: x.p.id, q: x.q })), phone, promo: code })
      : localQuote(phone);
  } catch (e) { if (n === seq && $("cs")) $("cs").innerHTML = `<div class="msg er">${esc(e.message)}</div>`; return; }
  if (n !== seq || !$("cs")) return;
  quote = q;
  const row = (a, b, c = "") => `<div class="sum ${c}"><span>${a}</span><span>${b}</span></div>`;
  const needPhone = AKOSH_API && digits(phone).length < 9;
  $("cs").innerHTML = row("Mahsulotlar", fmt(q.sub)) + (q.free ? row("🎁 Tekin (birinchi buyurtma)", "−" + fmt(q.free)) : "")
    + (q.disc ? row("Promokod", "−" + fmt(q.disc)) : "") + row("To‘lanadi", fmt(q.total), "t")
    + (needPhone ? `<div class="msg mt">Aksiya telefon raqam kiritilgach hisoblanadi.</div>` : "");
  $("pm").innerHTML = !code ? "" : needPhone ? "" : q.promoOk ? '<span class="ok">Promokod qo‘llandi</span>' : '<span class="er">Promokod noto‘g‘ri yoki faqat birinchi buyurtma uchun</span>';
  paybox();
}

function paybox() {
  const c = settings().card, el = $("pay");
  if (!el || !quote) return;
  if (!c.on || !c.num) { el.innerHTML = `<p class="mt">To‘lov bo‘yicha siz bilan bog‘lanamiz.</p>`; return; }
  if (!quote.total) { el.innerHTML = `<p class="ok">To‘lov talab qilinmaydi: summa 0 so‘m.</p>`; return; }
  el.innerHTML = `<h3>1. Avval to‘lov qiling</h3><div class="bx"><b style="font-size:20px;letter-spacing:1px">${esc(c.num)}</b><span>${esc(c.owner)}${c.bank ? " · " + esc(c.bank) : ""}</span><span>Summa: <b>${fmt(quote.total)}</b></span><button type="button" class="b g" id="cp">Karta raqamini nusxalash</button><span class="mt">${esc(c.note)}</span></div><label>2. To‘lov cheki (rasm)<input type="file" id="rc_f" accept="image/*"></label>${receipt ? '<div class="msg ok">Chek yuklandi ✓</div>' : ""}`;
  $("cp").onclick = () => {
    const t = c.num.replace(/\s/g, "");
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Nusxalandi"), () => toast("Raqamni qo‘lda nusxalang"));
  };
  $("rc_f").onchange = e => shrink(e.target.files[0], 1100, d => { receipt = d; paybox(); });
}

function shrink(file, max, done) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = im.width * k; c.height = im.height * k;
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      done(c.toDataURL("image/jpeg", .75));
    };
    im.onerror = () => toast("Rasm ochilmadi");
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

oc = function (open) {
  $("ov").classList.toggle("o", !!open);
  if (!open) return;
  const u = g("user", null) || {};
  const head = `<h2>Savatcha <button class="b g" onclick="oc(0)" aria-label="Yopish">✕</button></h2>`;
  if (!cartItems().length) { $("dr").innerHTML = head + `<p>Savatchangiz bo‘sh.</p><a class="b" href="#/c/Hammasi" onclick="oc(0)">Xarid qilish</a>`; return; }
  $("dr").innerHTML = head + `<div id="cl"></div>
  <h3>Yetkazib berish manzili</h3><input id="nm" placeholder="Ism" value="${esc(u.n || "")}"><input id="ph" placeholder="Telefon: +998" inputmode="tel" value="${esc(u.p || "")}">
  <select id="rg" onchange="rc()"><option value="">Viloyatni tanlang</option>${Object.keys(REG).map(k => `<option>${k}</option>`).join("")}</select><select id="ct"><option value="">Avval viloyatni tanlang</option></select><input id="ad" placeholder="Ko‘cha, uy raqami">
  <div class="row"><input id="pc" placeholder="Promokod" value="${esc(code)}"><button class="b g" onclick="pa()">Qo‘llash</button></div><div class="msg" id="pm"></div>
  <div id="cs"></div><div id="pay"></div><div class="msg er" id="em"></div><button class="b" id="go" style="width:100%" onclick="ck()">Buyurtma berish</button>`;
  $("ph").onchange = refresh;
  rl();
};
rl = function () {
  const it = cartItems();
  if (!it.length) { oc(1); cnt(); return; }
  $("cl").innerHTML = it.map(({ p, q }) => `<div class="it"><img src="${p.i || PH}" alt=""><div class="in"><span>${esc(p.n)}</span><b>${fmt(p.p)}</b></div><div class="q"><button onclick="ch(${p.id},-1)" aria-label="Kamaytirish">−</button><span>${q}</span><button onclick="ch(${p.id},1)" aria-label="Ko‘paytirish">+</button></div><button class="x" onclick="rm(${p.id})" aria-label="O‘chirish">🗑</button></div>`).join("");
  cnt(); refresh();
};
pa = function () { code = $("pc").value.trim().toUpperCase(); refresh(); };

const orderText = o => [`🛒 Yangi buyurtma #${o.id}`, ...o.it.map(i => `• ${i.n} × ${i.q}`),
  o.free ? `🎁 Tekin: ${fmt(o.free)}` : "", `💰 To‘lanadi: ${fmt(o.total)}`,
  `👤 ${o.n}`, `📞 ${o.p}`, `📍 ${o.r}, ${o.c}, ${o.a}`, o.paid ? "🧾 Chekni shu chatga yuboraman" : ""].filter(Boolean).join("\n");

function tgModal(o) {
  $("md").classList.add("o");
  $("mb").innerHTML = `<h2>Oxirgi qadam</h2><p>Buyurtma Telegramda yuborilishi kerak. Tugmani bosing, so‘ng <b>Yuborish</b>ni bosing${o.paid ? " va chek rasmini ham jo‘nating" : ""}.</p><a class="b" target="_blank" rel="noopener" href="https://t.me/${AKOSH_TG}?text=${encodeURIComponent(orderText(o))}">Telegramga yuborish</a><button class="b g" onclick="mc()">Yopish</button>`;
}

ck = async function () {
  if (busy) return;
  const v = id => $(id).value.trim();
  const n = v("nm"), p = v("ph"), r = v("rg"), c = v("ct"), a = v("ad"), em = $("em");
  if (!n || digits(p).length < 9 || !r || !c || !a) { em.textContent = "Ism, telefon, viloyat, shahar va manzilni to‘liq kiriting."; return; }
  if (!quote) { em.textContent = "Summa hisoblanmoqda, yana bir marta bosing."; refresh(); return; }
  const card = settings().card, paid = !!(card.on && card.num && quote.total > 0);
  if (paid && !receipt) { em.textContent = "Avval to‘lov qiling va chek rasmini yuklang."; return; }
  const it = cartItems();
  let o = { t: Date.now(), it: it.map(x => ({ n: x.p.n, q: x.q })), total: quote.total, free: quote.free, r, c, a, n, p, st: 0, paid, pay: paid ? "check" : "none" };
  busy = true; $("go").disabled = true; em.textContent = "";
  let notified = false;
  try {
    if (AKOSH_API) {
      const res = await api("/order", "POST", { items: it.map(x => ({ id: x.p.id, q: x.q })), name: n, phone: p, region: r, city: c, address: a, promo: code, receipt: paid ? receipt : "", expected: quote.total });
      o = { ...o, id: res.id, key: res.key }; notified = res.notified;
    } else o.id = Date.now().toString().slice(-6);
    sv("ord", [...g("ord", []), o]); sv("cart", {});
    if (!g("user", null)) sv("user", { n, p });
    receipt = ""; code = ""; quote = null;
    cnt(); oc(0); location.hash = "#/o";
    if (notified) toast("Buyurtma qabul qilindi"); else tgModal(o);
  } catch (e) {
    if ($("em")) $("em").textContent = e.message;
    if (e.status === 409) refresh();
  } finally { busy = false; if ($("go")) $("go").disabled = false; }
};

const STATUS = ["Yig‘ilmoqda", "Yetkazilmoqda", "Yetkazildi", "Bekor qilindi"];
const PAY = { check: "Tekshirilmoqda", ok: "Tasdiqlandi", no: "Rad etildi", none: "Talab qilinmadi" };
ordv = function () {
  const o = [...g("ord", [])].reverse();
  return `<section class="w"><div class="sh"><h2>Buyurtmalarim</h2></div>${o.length ? o.map(r =>
    `<div class="ord"><div class="oh"><b>Buyurtma #${esc(r.id)}</b><span class="mt">${new Date(r.t).toLocaleString("uz-UZ")}</span></div><p>${r.it.map(i => `${esc(i.n)} × ${i.q}`).join(", ")}</p><p class="mt">${esc(r.r)}, ${esc(r.c)}, ${esc(r.a)}</p><p>Holati: <b>${STATUS[r.st || 0]}</b><br>To‘lov: <b>${PAY[r.pay || "none"]}</b></p><div class="sum t"><span>Jami</span><span>${fmt(r.total)}</span></div></div>`).join("")
    : '<div class="empty"><b>Hali buyurtma yo‘q</b><a class="b" href="#/c/Hammasi">Xarid qilish</a></div>'}</section>`;
};
async function syncStatus() {
  const list = g("ord", []), keys = list.filter(o => o.key).slice(-20).map(o => o.id + "." + o.key);
  if (!AKOSH_API || !keys.length) return;
  try {
    const j = await api("/status?k=" + encodeURIComponent(keys.join(",")));
    let changed = false;
    list.forEach(o => { const x = j[o.id]; if (x && (x.st !== o.st || x.pay !== o.pay)) { Object.assign(o, x); changed = true; } });
    if (changed) { sv("ord", list); route(1); }
  } catch (e) {}
}

/* ---------- Admin panel ---------- */
let tab = "p", edit = null, newImg = "", orders = [], logged = false;
const hash = s => { let h = 5381; for (const ch of s) h = (h * 33 + ch.codePointAt(0)) >>> 0; return String(h); };
const field = (id, label, val, type = "text") => `<label>${label}<input id="${id}" type="${type}" value="${esc(val ?? "")}"></label>`;
const area = (id, label, val) => `<label>${label}<textarea id="${id}" rows="3">${esc(val ?? "")}</textarea></label>`;
const val = id => $(id).value.trim();

admv = function () { setTimeout(drawAdmin); return `<section class="w" id="adm"></section>`; };

function drawAdmin() {
  const box = $("adm");
  if (!box) return;
  if (!logged) {
    const make = !AKOSH_API && !g("apw", "");
    box.innerHTML = `<div class="sh"><h2>Admin panel</h2></div><div class="card" style="max-width:380px">${field("pw", make ? "Yangi parol o‘ylab toping (kamida 6 belgi)" : "Parol", "", "password")}<button class="b" data-a="login">Kirish</button></div>`;
    return;
  }
  const tabs = [["p", "Mahsulotlar"], ["o", "Buyurtmalar"], ["card", "Karta"], ["sale", "Aksiya"], ["site", "Sayt"], ["cat", "Kategoriyalar"]];
  const warn = !AKOSH_API ? "Sinov rejimi: o‘zgarishlar va buyurtmalar faqat shu telefonda ko‘rinadi. Server ulang (QOLLANMA.md)."
    : !published ? "Do‘kon hali serverga chiqarilmagan. “Saytga chiqarish” tugmasini bosing." : "";
  box.innerHTML = `<div class="sh"><h2>Admin panel</h2><button class="b g" data-a="out">Chiqish</button></div>${warn ? `<div class="bx">${warn}${AKOSH_API && !published ? '<button class="b" data-a="publish">Saytga chiqarish</button>' : ""}</div>` : ""}
  <div class="row" style="flex-wrap:wrap;margin-bottom:12px">${tabs.map(t => `<button class="b ${tab === t[0] ? "n" : "g"}" data-a="tab" data-v="${t[0]}">${t[1]}</button>`).join("")}</div>${VIEWS[tab]()}`;
  const f = $("a_f");
  if (f) f.onchange = () => shrink(f.files[0], 640, d => { newImg = d; $("a_i").src = d; });
}

const VIEWS = {
  p() {
    const x = prods().find(p => p.id === edit) || {};
    return `<div class="two"><div class="card"><h3>${edit ? "Tahrirlash" : "Yangi mahsulot"}</h3>${field("a_n", "Nomi", x.n)}<label>Kategoriya<select id="a_c">${CATS.map(c => `<option${x.c === c[0] ? " selected" : ""}>${esc(c[0])}</option>`).join("")}</select></label>${field("a_p", "Narxi (so‘m)", x.p, "number")}${field("a_o", "Eski narxi", x.o || "", "number")}${field("a_r", "Reyting (0 = yangi)", x.r || 0, "number")}${area("a_d", "Ta’rif", x.d)}<label>Rasm<input type="file" id="a_f" accept="image/*"></label><img id="a_i" class="pv" src="${newImg || x.i || PH}" alt=""><button class="b" data-a="psave">Saqlash</button>${edit ? '<button class="b g" data-a="pnew">Bekor qilish</button>' : ""}</div>
    <div class="card"><h3>Mahsulotlar (${prods().length})</h3>${prods().map(p => `<div class="al"><img src="${p.i || PH}" alt=""><span>${esc(p.n)}<br><small class="mt">${fmt(p.p)}</small></span><button class="b g" data-a="pedit" data-v="${p.id}" aria-label="Tahrirlash">✏️</button><button class="b g" data-a="pdel" data-v="${p.id}" aria-label="O‘chirish">🗑</button></div>`).join("")}</div></div>`;
  },
  o() {
    return `<button class="b g" data-a="reload">Yangilash</button> ${AKOSH_API ? '<button class="b g" data-a="test">Telegramni sinash</button>' : ""}<p class="mt">${orders.length} ta buyurtma</p>` + orders.map(o =>
      `<div class="ord"><div class="oh"><b>#${esc(o.id)} · ${fmt(o.total)}</b><span class="mt">${new Date(o.t).toLocaleString("uz-UZ")}</span></div><p>${o.it.map(i => `${esc(i.n)} × ${i.q}`).join(", ")}</p><p>${esc(o.n)} · <a href="tel:${esc(o.p)}">${esc(o.p)}</a><br><span class="mt">${esc(o.r)}, ${esc(o.c)}, ${esc(o.a)}</span></p>
      <label>Holati<select data-s="st" data-v="${esc(o.id)}">${STATUS.map((s, i) => `<option value="${i}"${(o.st || 0) === i ? " selected" : ""}>${s}</option>`).join("")}</select></label>
      <label>To‘lov<select data-s="pay" data-v="${esc(o.id)}">${Object.entries(PAY).map(([k, s]) => `<option value="${k}"${(o.pay || "none") === k ? " selected" : ""}>${s}</option>`).join("")}</select></label>
      ${AKOSH_API && o.paid ? `<button class="b g" data-a="receipt" data-v="${esc(o.id)}">Chekni ko‘rish</button> ` : ""}<button class="b n" data-a="odel" data-v="${esc(o.id)}">O‘chirish</button></div>`).join("");
  },
  card() {
    const c = settings().card;
    return `<div class="card"><h3>To‘lov kartasi</h3><label><input type="checkbox" id="c_on" style="width:auto"${c.on ? " checked" : ""}> Buyurtmadan oldin to‘lov talab qilinsin</label>${field("c_num", "Karta raqami (16 raqam)", c.num)}${field("c_own", "Karta egasi", c.owner)}${field("c_bank", "Bank / turi (Uzcard, Humo)", c.bank)}${area("c_note", "Mijozga izoh", c.note)}<button class="b" data-a="csave">Saqlash</button><p class="mt">Faqat karta raqami va egasini yozing. PIN, CVV yoki SMS kodni hech qachon kiritmang.</p></div>`;
  },
  sale() {
    const s = settings(), o = (v, t) => `<option value="${v}"${s.free === v ? " selected" : ""}>${t}</option>`;
    return `<div class="card"><h3>Aksiya</h3><label>Birinchi buyurtma<select id="s_free">${o("item", "1 ta eng arzon mahsulot tekin")}${o("order", "Butun buyurtma tekin")}${o("off", "O‘chirilgan")}</select></label>${field("s_code", "Promokod", s.promo.code)}${field("s_sum", "Promokod chegirmasi (so‘m)", s.promo.sum, "number")}<button class="b" data-a="ssave">Saqlash</button></div>`;
  },
  site() {
    const s = settings(), t = s.text;
    return `<div class="card"><h3>Sayt matnlari va aloqa</h3>${field("t_top", "Tepadagi e’lon (bo‘sh = avtomatik)", t.top)}${field("t_title", "Bosh sarlavha", t.title)}${field("t_sub", "Kichik sarlavha", t.sub)}${area("t_about", "Biz haqimizda", t.about)}${area("t_payment", "To‘lov sahifasi", t.payment)}${area("t_terms", "Shartlar", t.terms)}${field("t_ph", "Telefon", s.ph)}${field("t_instagram", "Instagram (https://...)", s.instagram)}${field("t_telegram", "Telegram (https://...)", s.telegram)}${field("t_youtube", "YouTube (https://...)", s.youtube)}<button class="b" data-a="tsave">Saqlash</button></div>`;
  },
  cat() {
    return `<div class="card"><h3>Kategoriyalar</h3>${area("k_list", "Har qatorda: emoji, bo‘sh joy, nomi", CATS.map(c => c[1] + " " + c[0]).join("\n")).replace('rows="3"', 'rows="13"')}<button class="b" data-a="ksave">Saqlash</button></div>`;
  }
};

async function loadOrders() {
  if (AKOSH_API) { try { orders = await api("/admin/orders"); } catch (e) { toast(e.message); } }
  else orders = [...g("ord", [])].reverse();
}
const done = async (ok) => { if (ok) { toast("Saqlandi"); drawAdmin(); } };
const withSet = patch => saveShop(prods(), { ...settings(), ...patch }).then(done);

const ACT = {
  async login() {
    const v = $("pw").value;
    if (AKOSH_API) {
      pass = v;
      try { await api("/admin/orders"); } catch (e) { pass = ""; toast(e.message); return; }
      try { sessionStorage.setItem("am_pass", v); } catch (e) {}
    } else {
      if (v.length < 6) return toast("Kamida 6 belgi");
      if (!g("apw", "")) sv("apw", hash(v));
      else if (g("apw", "") !== hash(v)) return toast("Parol noto‘g‘ri");
    }
    logged = true; await loadOrders(); drawAdmin();
  },
  out() { logged = false; pass = ""; try { sessionStorage.removeItem("am_pass"); } catch (e) {} drawAdmin(); },
  publish() { saveShop(prods(), settings()).then(done); },
  async tab(v) { tab = v; edit = null; newImg = ""; if (v === "o") await loadOrders(); drawAdmin(); },
  pnew() { edit = null; newImg = ""; drawAdmin(); },
  pedit(v) { edit = +v; newImg = ""; drawAdmin(); scrollTo(0, 0); },
  async psave() {
    const n = val("a_n"), p = +val("a_p");
    if (!n || !(p > 0)) return toast("Nom va narxni kiriting");
    const old = prods().find(x => x.id === edit);
    const item = { id: edit || Date.now(), n, c: val("a_c"), p, o: +val("a_o") || 0, r: Math.min(5, Math.max(0, +val("a_r") || 0)), d: val("a_d"), i: newImg || (old && old.i) || "" };
    const list = old ? prods().map(x => x.id === edit ? item : x) : [...prods(), item];
    if (await saveShop(list, settings())) { edit = null; newImg = ""; done(true); }
  },
  async pdel(v) {
    if (!confirm("Mahsulot o‘chirilsinmi?")) return;
    const c = { ...g("cart", {}) }; delete c[v]; sv("cart", c);
    if (await saveShop(prods().filter(p => p.id !== +v), settings())) { edit = null; cnt(); drawAdmin(); }
  },
  csave() {
    const num = val("c_num").replace(/\D/g, "");
    if (num && num.length !== 16) return toast("Karta raqami 16 ta raqam bo‘lishi kerak");
    withSet({ card: { on: $("c_on").checked, num: num.replace(/(\d{4})(?=\d)/g, "$1 "), owner: val("c_own"), bank: val("c_bank"), note: val("c_note") } });
  },
  ssave() { withSet({ free: val("s_free"), promo: { code: val("s_code").toUpperCase(), sum: Math.max(0, +val("s_sum") || 0) } }); },
  tsave() {
    const text = {}, extra = { ph: val("t_ph") };
    ["top", "title", "sub", "about", "payment", "terms"].forEach(k => text[k] = val("t_" + k));
    ["instagram", "telegram", "youtube"].forEach(k => { const v = val("t_" + k); extra[k] = v.startsWith("https://") ? v : ""; });
    withSet({ text, ...extra });
  },
  ksave() {
    const cats = $("k_list").value.split("\n").map(l => l.replace(/[<>"&]/g, "").trim()).filter(Boolean).map(l => {
      const i = l.indexOf(" ");
      return i < 0 ? [l, "📦"] : [l.slice(i + 1).trim(), l.slice(0, i)];
    });
    if (!cats.length) return toast("Kamida bitta kategoriya kerak");
    withSet({ cats });
  },
  async reload() { await loadOrders(); drawAdmin(); },
  async test() { try { await api("/admin/test", "POST"); toast("Telegramga sinov xabari yuborildi"); } catch (e) { toast(e.message); } },
  async receipt(v) {
    try {
      const j = await api("/admin/receipt?id=" + encodeURIComponent(v));
      $("md").classList.add("o");
      $("mb").innerHTML = `<img src="${esc(j.receipt)}" alt="Chek" style="max-width:100%;max-height:70vh;object-fit:contain"><button class="b g" onclick="mc()">Yopish</button>`;
    } catch (e) { toast(e.message); }
  },
  async odel(v) {
    if (!confirm("Buyurtma o‘chirilsinmi?")) return;
    if (AKOSH_API) { try { await api("/admin/order?id=" + encodeURIComponent(v), "DELETE"); } catch (e) { return toast(e.message); } }
    else sv("ord", g("ord", []).filter(o => String(o.id) !== v));
    await loadOrders(); drawAdmin();
  }
};
$("m").addEventListener("click", e => {
  const b = e.target.closest("[data-a]");
  if (b) ACT[b.dataset.a](b.dataset.v);
});
$("m").addEventListener("change", async e => {
  const el = e.target.closest("[data-s]");
  if (!el) return;
  const id = el.dataset.v, k = el.dataset.s, v = k === "st" ? +el.value : el.value;
  if (AKOSH_API) { try { await api("/admin/order", "PATCH", { id, [k]: v }); } catch (err) { return toast(err.message); } }
  else sv("ord", g("ord", []).map(o => String(o.id) === id ? { ...o, [k]: v } : o));
  await loadOrders(); toast("Saqlandi");
});

/* ---------- Ishga tushirish ---------- */
async function start() {
  if (AKOSH_API) {
    try { useShop((await api("/data")).shop); }
    catch (e) { toast("Serverga ulanib bo‘lmadi"); }
  }
  applyUI(); cnt(); route();
  syncStatus();
}
addEventListener("hashchange", () => { if (location.hash === "#/o") syncStatus(); });
start();
})();
