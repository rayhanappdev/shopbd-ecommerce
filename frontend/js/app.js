// ShopBD SPA entry: hash router + global actions (cart / wishlist).
import { store } from "./store.js";
import { api } from "./api.js";
import { toast } from "./utils.js";
import { renderHeader } from "./components/header.js";
import { renderFooter } from "./components/footer.js";
import { initCartDrawer, refreshCartCount, openCartDrawer } from "./components/cartDrawer.js";
import { renderHome } from "./views/home.js";
import { renderShop } from "./views/shop.js";
import { renderProduct } from "./views/product.js";
import { renderCart } from "./views/cart.js";
import { renderCheckout } from "./views/checkout.js";
import { renderOrders } from "./views/orders.js";
import { renderAccount } from "./views/account.js";
import { renderAdmin } from "./views/admin.js";
import { renderNotFound } from "./views/notFound.js";

const app = document.getElementById("app");
let cleanup = null;

function parseRoute() {
  const raw = (location.hash || "#/").replace(/^#/, "");
  const [path, query = ""] = raw.split("?");
  const params = Object.fromEntries(new URLSearchParams(query));
  const segments = path.split("/").filter(Boolean);
  return { segments, params };
}

async function route() {
  if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
  renderHeader();
  const { segments, params } = parseRoute();
  const [head, arg] = segments;
  window.scrollTo({ top: 0 });
  try {
    if (!head) cleanup = await renderHome(app);
    else if (head === "shop") await renderShop(app, params);
    else if (head === "product" && arg) await renderProduct(app, { id: decodeURIComponent(arg) });
    else if (head === "cart") await renderCart(app);
    else if (head === "checkout") await renderCheckout(app);
    else if (head === "orders") await renderOrders(app, params);
    else if (head === "account") await renderAccount(app, params);
    else if (head === "admin") await renderAdmin(app, params);
    else renderNotFound(app);
  } catch (e) {
    toast(e.message || "Kichu ekta bhul hoyeche.", "error");
    renderNotFound(app);
  }
  renderHeader();
}

// Global delegated actions used by product cards everywhere.
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === "add-cart") {
    btn.disabled = true; const label = btn.innerHTML; btn.textContent = "Adding…";
    try {
      await api.addCartItem(id, 1);
      await refreshCartCount();
      toast("Cart-e add hoyeche 🛒");
      openCartDrawer();
    } catch (err) { toast(err.message, "error"); }
    finally { btn.disabled = false; btn.innerHTML = label; }
  }
  if (btn.dataset.action === "wishlist") toggleWishlist(id, btn);
});
document.addEventListener("shopbd:toggle-wishlist", (e) => toggleWishlist(e.detail.id, e.detail.btn));

async function toggleWishlist(id, btn) {
  const key = String(id);
  const adding = !store.wishlist.has(key);
  if (adding) store.wishlist.add(key); else store.wishlist.delete(key);
  store.saveWishlist();
  if (btn) {
    if (btn.classList.contains("wish-btn")) { btn.textContent = adding ? "❤️" : "🤍"; btn.classList.toggle("active", adding); }
    else btn.textContent = adding ? "❤️ Wishlisted" : "🤍 Wishlist";
  }
  toast(adding ? "Wishlist-e add hoyeche ❤️" : "Wishlist theke sorano hoyeche");
  if (store.user) {
    try { adding ? await api.addWishlist(id) : await api.removeWishlist(id); }
    catch (e) { if (e.status !== 401) toast("Wishlist sync failed: " + e.message, "warn"); }
  }
}

store.subscribe(() => renderHeader());
window.addEventListener("hashchange", route);
renderFooter();
initCartDrawer();
route();
refreshCartCount();
