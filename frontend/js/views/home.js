import { api, productList, listOf } from "../api.js";
import { esc, toast, skeletonGrid, emptyState } from "../utils.js";
import { productGrid } from "../components/productCard.js";

export async function renderHome(el) {
  el.innerHTML = '<div class="container page-pad">' +
    '<section class="hero"><div><span class="badge" style="background:rgba(255,255,255,.2);color:#fff">🇧🇩 Bangladesh-er Nijer Shop</span>' +
    "<h1>Quality Ponno,<br>Sothik Daam! 🎉</h1>" +
    "<p>Electronics, fashion, grocery shoho hajar hajar ponno — bKash, Nagad ba Cash on Delivery-te ghore boshe order korun. সারা দেশে দ্রুত ডেলিভারি!</p>" +
    '<div class="hero-cta"><a class="btn btn-accent" href="#/shop">🛍️ Shop Now</a><a class="btn btn-outline" style="border-color:#fff;color:#fff" href="#/shop?flash=1">⚡ Flash Deals</a></div>' +
    '<div class="hero-stats"><div><b>50k+</b><span>Happy Customers</span></div><div><b>64</b><span>Districts Covered</span></div><div><b>4.8★</b><span>Average Rating</span></div></div></div>' +
    '<div class="hero-art">🛒</div></section>' +
    '<div class="section-head"><h2>🗂️ Shop by Category</h2><a href="#/shop">View all →</a></div><div id="home-cats">' + skeletonGrid(6) + "</div>" +
    '<section class="flash-band"><h2>⚡ Flash Deals</h2><span>Ajker sera offer — stock shesh howar agei order korun!</span>' +
    '<div class="countdown" id="countdown"></div></section><div id="home-flash" class="mt">' + skeletonGrid(4) + "</div>" +
    '<div class="banner-grid">' +
      '<div class="promo-banner" style="background:linear-gradient(120deg,#7c2d12,#ea580c)"><span class="bg-emoji">📱</span><h3>Electronics Fest</h3><p>Phones, earbuds &amp; gadgets-e up to 40% off</p><a class="btn btn-accent btn-sm" href="#/shop?category=Electronics">Shop Electronics</a></div>' +
      '<div class="promo-banner" style="background:linear-gradient(120deg,#134e4a,#0d9488)"><span class="bg-emoji">👗</span><h3>Fashion Week</h3><p>New season style — saree, panjabi, kurti &amp; more</p><a class="btn btn-primary btn-sm" href="#/shop?category=Fashion">Shop Fashion</a></div>' +
    "</div>" +
    '<div class="section-head"><h2>⭐ Featured Products</h2><a href="#/shop?featured=1">View all →</a></div><div id="home-featured">' + skeletonGrid(4) + "</div>" +
    '<div class="section-head"><h2>🆕 New Arrivals</h2><a href="#/shop?sort=newest">View all →</a></div><div id="home-new">' + skeletonGrid(4) + "</div>" +
    '<div class="section-head"><h2>💚 Why ShopBD?</h2></div><div class="why-grid">' +
      [["🚚","Fast Delivery","Dhaka-te 24 ghonta, sara deshe 2–4 din"],["💵","Cash on Delivery","Ponno hate peye taka din — zero risk"],
       ["✅","100% Original","Verified seller, quality-checked ponno"],["↩️","7-Day Return","Pochondo na hole shohoj return"]]
      .map(([e,t,d]) => '<div class="why-card"><span class="emoji">' + e + "</span><h3>" + t + '</h3><p class="muted">' + d + "</p></div>").join("") +
    "</div>" +
    '<section class="newsletter"><h2>📬 Offer-er Khobor Paan!</h2><p class="muted">Email din — flash deal ar coupon code shobar age apnar inbox-e.</p>' +
    '<form id="newsletter-form"><input type="email" required placeholder="your@email.com"><button class="btn btn-primary" type="submit">Subscribe</button></form></section>' +
    "</div>";

  const timer = startCountdown(el.querySelector("#countdown"));
  el.querySelector("#newsletter-form").onsubmit = (e) => { e.preventDefault(); toast("Dhonnobad! Offer-er khobor email-e paben 📬"); e.target.reset(); };

  const fill = async (selector, loader, emptyMsg) => {
    const box = el.querySelector(selector);
    try {
      const items = await loader();
      box.innerHTML = items.length ? items : emptyState("📭", "Nothing here yet", emptyMsg, "#/shop", "Browse Shop");
    } catch (e) {
      box.innerHTML = emptyState("⚠️", "Load kora gelo na", e.message, "#/shop", "Browse Shop");
    }
  };
  await Promise.all([
    fill("#home-cats", async () => {
      const cats = listOf(await api.categories(), ["categories", "items"]);
      return cats.length ? '<div class="category-grid">' + cats.map((c) =>
        '<a class="category-tile" href="#/shop?category=' + encodeURIComponent(c.name) + '"><span class="emoji">' + esc(c.emoji || "🗂️") +
        "</span><b>" + esc(c.name) + "</b><span>" + (c.count ?? 0) + " products</span></a>").join("") + "</div>" : "";
    }, "Categories will appear once the catalogue is ready."),
    fill("#home-flash", async () => { const { items } = productList(await api.products({ flash: 1, limit: 8 })); return items.length ? productGrid(items) : ""; },
      "No flash deals running right now — check back soon!"),
    fill("#home-featured", async () => { const { items } = productList(await api.products({ featured: 1, limit: 8 })); return items.length ? productGrid(items) : ""; },
      "Featured products are being curated."),
    fill("#home-new", async () => { const { items } = productList(await api.products({ sort: "newest", limit: 8 })); return items.length ? productGrid(items) : ""; },
      "New products coming soon."),
  ]);
  return () => clearInterval(timer);
}
function startCountdown(box) {
  const tick = () => {
    if (!box.isConnected) return;
    const now = new Date(); const end = new Date(now); end.setHours(23, 59, 59, 999);
    let s = Math.max(0, Math.floor((end - now) / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    box.innerHTML = [[h, "Hours"], [m, "Mins"], [sec, "Secs"]]
      .map(([v, l]) => '<div class="unit"><b>' + String(v).padStart(2, "0") + "</b><span>" + l + "</span></div>").join("");
  };
  tick(); return setInterval(tick, 1000);
}
