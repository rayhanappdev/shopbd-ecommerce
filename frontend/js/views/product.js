import { api } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, stars, discountPct, gradientOf, emojiOf, toast, emptyState, formatDate, setLoading } from "../utils.js";
import { productGrid } from "../components/productCard.js";
import { refreshCartCount } from "../components/cartDrawer.js";

export async function renderProduct(el, params = {}) {
  el.innerHTML = '<div class="container page-pad"><div class="spinner"></div></div>';
  let product, reviews = [], related = [];
  try {
    const data = await api.product(params.id);
    product = data?.product || data;
    reviews = data?.reviews || product?.reviews || [];
    related = data?.related || [];
  } catch (e) {
    el.innerHTML = '<div class="container page-pad">' + emptyState("⚠️", "Product pawa gelo na", e.message, "#/shop", "Back to Shop") + "</div>";
    return;
  }
  if (!product?.id && !product?.name) {
    el.innerHTML = '<div class="container page-pad">' + emptyState("📭", "Product not found", "Ei ponnoti hoyto soriye fela hoyeche.", "#/shop", "Back to Shop") + "</div>";
    return;
  }
  const pct = discountPct(product);
  const out = Number(product.stock) <= 0;
  const inWish = store.wishlist.has(String(product.id));
  const variants = [gradientOf(product),
    "linear-gradient(135deg,#fef3c7,#fde68a)", "linear-gradient(135deg,#e0f2fe,#bae6fd)", "linear-gradient(135deg,#fce7f3,#fbcfe8)"];
  el.innerHTML = '<div class="container page-pad">' +
    '<nav class="breadcrumb"><a href="#/">Home</a> › <a href="#/shop">Shop</a> › ' +
      '<a href="#/shop?category=' + encodeURIComponent(product.category || "") + '">' + esc(product.category || "General") + "</a> › " + esc(product.name) + "</nav>" +
    '<div class="product-detail"><div>' +
      '<div class="gallery-main" id="gallery-main" style="background:' + esc(variants[0]) + '">' +
        (pct ? '<span class="discount-tag" style="position:absolute;top:16px;left:16px;background:var(--danger);color:#fff;font-weight:800;padding:.3rem .8rem;border-radius:999px">-' + pct + "% OFF</span>" : "") +
        "<span>" + esc(emojiOf(product)) + "</span></div>" +
      '<div class="gallery-thumbs">' + variants.map((g, i) =>
        '<button class="gallery-thumb' + (i === 0 ? " active" : "") + '" data-thumb="' + i + '" style="background:' + esc(g) + '">' + esc(emojiOf(product)) + "</button>").join("") + "</div>" +
    "</div><div>" +
      '<span class="badge">' + esc(product.category || "General") + "</span>" +
      (product.flashDeal ? ' <span class="badge badge-amber">⚡ Flash Deal</span>' : "") +
      (product.featured ? ' <span class="badge badge-blue">⭐ Featured</span>' : "") +
      "<h1 style=\"margin:.6rem 0\">" + esc(product.name) + "</h1>" +
      '<p class="muted">' + (product.brand ? "Brand: <b>" + esc(product.brand) + "</b> • " : "") +
        stars(product.rating) + " " + (Number(product.rating) || 0).toFixed(1) + " (" + (product.ratingCount || reviews.length || 0) + " reviews)" +
        (product.sold ? " • " + product.sold + " sold" : "") + "</p>" +
      '<p style="margin:1rem 0"><span class="detail-price">' + formatBDT(product.price) + "</span>" +
        (pct ? '<span class="old-price" style="font-size:1.15rem">' + formatBDT(product.oldPrice) + '</span> <span class="badge badge-red">Save ' + formatBDT(product.oldPrice - product.price) + "</span>" : "") + "</p>" +
      (out ? '<p class="stock-low">❌ Out of stock</p>'
           : Number(product.stock) <= 5 ? '<p class="stock-low">🔥 Hurry — only ' + product.stock + " left in stock!</p>"
           : '<p class="stock-ok">✅ In stock (' + product.stock + " available)</p>") +
      '<p class="mt">' + esc(product.description || "Quality-guaranteed original product from ShopBD.") + "</p>" +
      '<div class="detail-actions"><span class="qty-control"><button id="qty-dec">−</button><span id="qty-val">1</span><button id="qty-inc">+</button></span>' +
        '<button class="btn btn-outline" id="wish-btn">' + (inWish ? "❤️ Wishlisted" : "🤍 Wishlist") + "</button></div>" +
      '<div class="detail-actions" style="margin-top:0">' +
        '<button class="btn btn-primary" id="add-cart"' + (out ? " disabled" : "") + ">🛒 Add to Cart</button>" +
        '<button class="btn btn-accent" id="buy-now"' + (out ? " disabled" : "") + ">⚡ Buy Now</button></div>" +
      '<div class="perk-list"><div>🚚 Dhaka-te 24h delivery</div><div>💵 Cash on Delivery</div>' +
      '<div>↩️ 7-day easy return</div><div>🛡️ 100% original</div></div>' +
    "</div></div>" +
    '<div class="reviews-wrap"><section><h2>💬 Customer Reviews (' + reviews.length + ')</h2><div class="mt" id="review-list">' +
      (reviews.length ? reviews.map(reviewCard).join("")
        : '<div class="empty-state"><span class="big">💬</span><h3>No reviews yet</h3><p class="muted">Prothom review-ti apni-i din!</p></div>') +
    '</div></section><section class="card" style="padding:1.5rem"><h3>✍️ Write a Review</h3>' +
      (store.user
        ? '<form id="review-form" class="mt"><label>Your rating</label><div class="rating-input" id="rating-input">' +
            [1,2,3,4,5].map((n) => '<button type="button" data-star="' + n + '">★</button>').join("") + "</div>" +
            '<label class="mt" for="review-comment">Comment</label><textarea id="review-comment" rows="4" required placeholder="Ponnoti kemon laglo?"></textarea>' +
            '<button class="btn btn-primary btn-block mt" type="submit">Submit Review</button></form>'
        : '<p class="muted mt">Review dite login korun.</p><a class="btn btn-primary mt" href="#/account">Login</a>') +
    "</section></div>" +
    (related.length ? '<div class="section-head"><h2>🔗 Related Products</h2></div>' + productGrid(related) : "") +
    "</div>";

  el.querySelectorAll("[data-thumb]").forEach((t) => t.onclick = () => {
    el.querySelector("#gallery-main").style.background = variants[Number(t.dataset.thumb)];
    el.querySelectorAll("[data-thumb]").forEach((x) => x.classList.toggle("active", x === t));
  });
  let qty = 1;
  const qtyVal = el.querySelector("#qty-val");
  el.querySelector("#qty-inc").onclick = () => { qty = Math.min(qty + 1, Number(product.stock) || 99); qtyVal.textContent = qty; };
  el.querySelector("#qty-dec").onclick = () => { qty = Math.max(1, qty - 1); qtyVal.textContent = qty; };
  const addToCart = async (btn) => {
    setLoading(btn, true, "Adding…");
    try { await api.addCartItem(product.id, qty); await refreshCartCount(); toast("Cart-e add hoyeche 🛒"); return true; }
    catch (e) { toast(e.message, "error"); return false; }
    finally { setLoading(btn, false); }
  };
  el.querySelector("#add-cart").onclick = (e) => addToCart(e.currentTarget);
  el.querySelector("#buy-now").onclick = async (e) => { if (await addToCart(e.currentTarget)) location.hash = "#/checkout"; };
  el.querySelector("#wish-btn").onclick = (e) =>
    document.dispatchEvent(new CustomEvent("shopbd:toggle-wishlist", { detail: { id: String(product.id), btn: e.currentTarget } }));

  const form = el.querySelector("#review-form");
  if (form) {
    let rating = 5;
    const paint = () => el.querySelectorAll("[data-star]").forEach((b) => b.classList.toggle("on", Number(b.dataset.star) <= rating));
    paint();
    el.querySelectorAll("[data-star]").forEach((b) => b.onclick = () => { rating = Number(b.dataset.star); paint(); });
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = form.querySelector('[type="submit"]'); setLoading(btn, true, "Submitting…");
      try {
        const saved = await api.addReview(product.id, { rating, comment: el.querySelector("#review-comment").value.trim() });
        const review = saved?.review || saved || { rating, comment: el.querySelector("#review-comment").value.trim(), userName: store.user?.name, createdAt: new Date().toISOString() };
        const list = el.querySelector("#review-list");
        if (list.querySelector(".empty-state")) list.innerHTML = "";
        list.insertAdjacentHTML("afterbegin", reviewCard(review));
        form.reset(); rating = 5; paint();
        toast("Review-er jonno dhonnobad! ⭐");
      } catch (err) { toast(err.message, "error"); }
      finally { setLoading(btn, false); }
    };
  }
}
function reviewCard(r) {
  return '<div class="review-card"><div class="review-head"><b>👤 ' + esc(r.userName || r.name || r.user?.name || "Verified Buyer") +
    '</b><span class="muted small">' + formatDate(r.createdAt) + "</span></div>" +
    '<div>' + stars(r.rating) + '</div><p class="mt">' + esc(r.comment || "") + "</p></div>";
}
