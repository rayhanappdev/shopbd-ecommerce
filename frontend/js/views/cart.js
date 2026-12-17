import { api, cartData } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, toast, emptyState, gradientOf, setLoading } from "../utils.js";
import { refreshCartCount } from "../components/cartDrawer.js";

export const deliveryCharge = (subtotal, coupon) => {
  if (!subtotal) return 0;
  if (coupon?.freeDelivery || subtotal >= 1000) return 0;
  return 60;
};

// Re-validate a stored coupon against the current subtotal (qty may have changed).
export async function resolveCoupon(subtotal) {
  if (!store.coupon?.code) return null;
  try {
    const r = await api.validateCoupon(store.coupon.code, subtotal);
    const coupon = { code: r.code || store.coupon.code, type: r.type, value: r.value,
      discount: r.discount || 0, freeDelivery: !!r.freeDelivery };
    store.setCoupon(coupon); return coupon;
  } catch (e) { store.setCoupon(null); return null; }
}

export async function renderCart(el) {
  el.innerHTML = '<div class="container page-pad"><h1>🛒 Your Cart</h1><div class="spinner"></div></div>';
  let cart;
  try { cart = cartData(await api.cart()); }
  catch (e) {
    el.innerHTML = '<div class="container page-pad"><h1>🛒 Your Cart</h1><div class="mt">' +
      emptyState("⚠️", "Cart load failed", e.message, "#/shop", "Continue Shopping") + "</div></div>";
    return;
  }
  store.setCartCount(cart.items.reduce((s, i) => s + (i.qty || 1), 0));
  if (!cart.items.length) {
    el.innerHTML = '<div class="container page-pad"><h1>🛒 Your Cart</h1><div class="mt">' +
      emptyState("🛒", "Cart khali!", "Pochonder ponno add kore checkout korun.", "#/shop", "Start Shopping") + "</div></div>";
    return;
  }
  const coupon = await resolveCoupon(cart.subtotal);
  const discount = coupon ? Math.min(coupon.discount || 0, cart.subtotal) : 0;
  const delivery = deliveryCharge(cart.subtotal, coupon);
  const remaining = Math.max(0, 1000 - cart.subtotal);
  el.innerHTML = '<div class="container page-pad"><h1>🛒 Your Cart</h1><p class="muted mb">' +
    store.cartCount + " item(s) • Checkout-er age quantity check kore nin.</p>" +
    '<div class="cart-layout"><section>' +
    cart.items.map((i) =>
      '<div class="cart-item"><div class="thumb" style="background:' + esc(gradientOf(i)) + '">' + esc(i.emoji || "🛍️") + "</div>" +
      '<div class="info"><a href="#/product/' + esc(i.productId) + '"><b>' + esc(i.name) + '</b></a>' +
      '<div class="muted small">' + formatBDT(i.price) + " each</div>" +
      '<div style="display:flex;gap:.6rem;align-items:center;margin-top:.5rem;flex-wrap:wrap">' +
        '<span class="qty-control"><button data-dec="' + esc(i.productId) + '">−</button><span>' + i.qty + '</span><button data-inc="' + esc(i.productId) + '">+</button></span>' +
        '<button class="btn btn-ghost btn-sm" data-remove="' + esc(i.productId) + '">🗑️ Remove</button></div></div>' +
      '<b style="font-size:1.08rem">' + formatBDT(i.price * i.qty) + "</b></div>").join("") +
    '<a class="btn btn-ghost" href="#/shop">← Continue Shopping</a></section>' +
    '<aside class="summary-card"><h3>🧾 Order Summary</h3>' +
      (remaining > 0
        ? '<p class="small mt">🚚 Add <b>' + formatBDT(remaining) + '</b> more for FREE delivery</p><div class="free-ship-bar"><i style="width:' + Math.min(100, cart.subtotal / 10) + '%"></i></div>'
        : '<p class="small mt" style="color:var(--success);font-weight:700">🎉 FREE delivery unlocked!</p>') +
      '<div class="coupon-row"><input id="coupon-input" placeholder="Coupon code (e.g. WELCOME10)" value="' + esc(coupon?.code || "") + '">' +
      '<button class="btn btn-outline" id="coupon-apply">Apply</button></div>' +
      (coupon ? '<p class="small" style="color:var(--success);font-weight:700">✅ ' + esc(coupon.code) + " applied" +
        (coupon.freeDelivery ? " — free delivery!" : "") + ' <button class="btn btn-ghost btn-sm" id="coupon-remove">✕</button></p>' : "") +
      '<div class="summary-row"><span>Subtotal</span><span>' + formatBDT(cart.subtotal) + "</span></div>" +
      (discount ? '<div class="summary-row" style="color:var(--success)"><span>Coupon discount</span><span>−' + formatBDT(discount) + "</span></div>" : "") +
      '<div class="summary-row"><span>Delivery charge</span><span>' + (delivery ? formatBDT(delivery) : "FREE") + "</span></div>" +
      '<div class="summary-row total"><span>Total</span><span>' + formatBDT(cart.subtotal - discount + delivery) + "</span></div>" +
      '<a class="btn btn-primary btn-block mt" href="#/checkout">Proceed to Checkout →</a>' +
      '<p class="small muted center mt">💜 bKash • 🧡 Nagad • 💵 COD • 💳 Card</p></aside>' +
    "</div></div>";

  const rerender = () => renderCart(el);
  el.querySelectorAll("[data-inc]").forEach((b) => b.onclick = async () => {
    const item = cart.items.find((i) => String(i.productId) === b.dataset.inc);
    try { await api.updateCartItem(b.dataset.inc, (item?.qty || 1) + 1); await rerender(); } catch (e) { toast(e.message, "error"); }
  });
  el.querySelectorAll("[data-dec]").forEach((b) => b.onclick = async () => {
    const item = cart.items.find((i) => String(i.productId) === b.dataset.dec);
    try { await api.updateCartItem(b.dataset.dec, Math.max(1, (item?.qty || 1) - 1)); await rerender(); } catch (e) { toast(e.message, "error"); }
  });
  el.querySelectorAll("[data-remove]").forEach((b) => b.onclick = async () => {
    try { await api.removeCartItem(b.dataset.remove); toast("Removed from cart"); await refreshCartCount(); await rerender(); }
    catch (e) { toast(e.message, "error"); }
  });
  el.querySelector("#coupon-apply").onclick = async (e) => {
    const code = el.querySelector("#coupon-input").value.trim().toUpperCase();
    if (!code) return toast("Coupon code likhun", "warn");
    setLoading(e.currentTarget, true, "Checking…");
    try {
      const result = await api.validateCoupon(code, cart.subtotal);
      store.setCoupon({ code: result.code || code, type: result.type, value: result.value,
        discount: result.discount || 0, freeDelivery: !!result.freeDelivery });
      toast("Coupon applied! 🎉"); await rerender();
    } catch (err) { toast(err.message, "error"); setLoading(e.currentTarget, false); }
  };
  const removeBtn = el.querySelector("#coupon-remove");
  if (removeBtn) removeBtn.onclick = async () => { store.setCoupon(null); await rerender(); };
}
