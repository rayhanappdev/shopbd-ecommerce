import { api, cartData } from "../api.js";
import { store } from "../store.js";
import { esc, formatBDT, toast, gradientOf } from "../utils.js";

let root;
export function initCartDrawer() {
  root = document.getElementById("cart-drawer-root");
  root.innerHTML = '<div class="drawer-overlay" id="drawer-overlay"></div>' +
    '<aside class="cart-drawer" id="cart-drawer" aria-label="Shopping cart">' +
    '<div class="drawer-head"><h3>🛒 Your Cart <span class="muted small" id="drawer-count"></span></h3>' +
    '<button class="modal-close" id="drawer-close" aria-label="Close cart">✕</button></div>' +
    '<div class="drawer-items" id="drawer-items"></div>' +
    '<div class="drawer-foot" id="drawer-foot"></div></aside>';
  root.querySelector("#drawer-close").onclick = closeCartDrawer;
  root.querySelector("#drawer-overlay").onclick = closeCartDrawer;
  document.addEventListener("shopbd:open-cart", openCartDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCartDrawer(); });
}
export function closeCartDrawer() {
  root?.querySelector("#cart-drawer")?.classList.remove("open");
  root?.querySelector("#drawer-overlay")?.classList.remove("open");
}
export async function openCartDrawer() {
  root.querySelector("#cart-drawer").classList.add("open");
  root.querySelector("#drawer-overlay").classList.add("open");
  await refreshDrawer();
}
export async function refreshCartCount() {
  try {
    const { items } = cartData(await api.cart());
    store.setCartCount(items.reduce((s, i) => s + (i.qty || 1), 0));
    return items;
  } catch (e) { return null; }
}
async function refreshDrawer() {
  const box = root.querySelector("#drawer-items");
  const foot = root.querySelector("#drawer-foot");
  box.innerHTML = '<div class="spinner"></div>'; foot.innerHTML = "";
  try {
    const { items, subtotal } = cartData(await api.cart());
    store.setCartCount(items.reduce((s, i) => s + (i.qty || 1), 0));
    root.querySelector("#drawer-count").textContent = items.length ? "(" + store.cartCount + " items)" : "";
    if (!items.length) {
      box.innerHTML = '<div class="empty-state"><span class="big">🛒</span><h3>Cart is empty</h3>' +
        '<p class="muted mb">Kichu ponno add korun, tarpor checkout!</p>' +
        '<a class="btn btn-primary" href="#/shop" id="drawer-shop">Start Shopping</a></div>';
      box.querySelector("#drawer-shop").onclick = closeCartDrawer;
      return;
    }
    box.innerHTML = items.map((i) =>
      '<div class="cart-line"><div class="thumb" style="background:' + esc(gradientOf(i)) + '">' + esc(i.emoji || "🛍️") + "</div>" +
      '<div class="info"><div class="name">' + esc(i.name) + '</div><div class="small muted">' + formatBDT(i.price) + " × " + i.qty + "</div>" +
      '<div style="display:flex;gap:.5rem;align-items:center;margin-top:.35rem">' +
        '<span class="qty-control"><button data-dec="' + esc(i.productId) + '">−</button><span>' + i.qty + '</span><button data-inc="' + esc(i.productId) + '">+</button></span>' +
        '<button class="btn btn-ghost btn-sm" data-remove="' + esc(i.productId) + '">🗑️</button></div></div>' +
      '<b>' + formatBDT(i.price * i.qty) + "</b></div>").join("");
    const remaining = Math.max(0, 1000 - subtotal);
    foot.innerHTML =
      (remaining > 0
        ? '<p class="small">🚚 Add <b>' + formatBDT(remaining) + '</b> more for FREE delivery!</p><div class="free-ship-bar"><i style="width:' + Math.min(100, subtotal / 10) + '%"></i></div>'
        : '<p class="small" style="color:var(--success);font-weight:700">🎉 You unlocked FREE delivery!</p>') +
      '<div class="summary-row total"><span>Subtotal</span><span>' + formatBDT(subtotal) + "</span></div>" +
      '<a class="btn btn-primary btn-block mt" href="#/checkout" id="drawer-checkout">Checkout →</a>' +
      '<a class="btn btn-ghost btn-block" style="margin-top:.55rem" href="#/cart" id="drawer-view">View Full Cart</a>';
    foot.querySelector("#drawer-checkout").onclick = closeCartDrawer;
    foot.querySelector("#drawer-view").onclick = closeCartDrawer;
    box.querySelectorAll("[data-inc]").forEach((b) => b.onclick = () => changeQty(b.dataset.inc, 1, items));
    box.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => changeQty(b.dataset.dec, -1, items));
    box.querySelectorAll("[data-remove]").forEach((b) => b.onclick = async () => {
      try { await api.removeCartItem(b.dataset.remove); toast("Removed from cart"); await refreshDrawer(); }
      catch (e) { toast(e.message, "error"); }
    });
  } catch (e) {
    box.innerHTML = '<div class="empty-state"><span class="big">⚠️</span><h3>Cart load failed</h3><p class="muted">' + esc(e.message) + "</p></div>";
  }
}
async function changeQty(productId, delta, items) {
  const item = items.find((i) => String(i.productId) === String(productId));
  const qty = Math.max(1, (item?.qty || 1) + delta);
  try { await api.updateCartItem(productId, qty); await refreshDrawer(); }
  catch (e) { toast(e.message, "error"); }
}
