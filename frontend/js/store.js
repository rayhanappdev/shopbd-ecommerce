// Central client state: auth, theme, cart count, wishlist fallback.
const listeners = new Set();
function uuid() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return "sess-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
}
let sessionId = localStorage.getItem("shopbd_session");
if (!sessionId) { sessionId = uuid(); localStorage.setItem("shopbd_session", sessionId); }

export const store = {
  sessionId,
  token: localStorage.getItem("shopbd_token") || null,
  user: JSON.parse(localStorage.getItem("shopbd_user") || "null"),
  theme: localStorage.getItem("shopbd_theme") || "light",
  cartCount: 0,
  wishlist: new Set(JSON.parse(localStorage.getItem("shopbd_wishlist") || "[]")),
  coupon: JSON.parse(sessionStorage.getItem("shopbd_coupon") || "null"),
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit() { listeners.forEach((fn) => { try { fn(store); } catch (e) { /* listener guard */ } }); },
  setAuth(token, user) {
    store.token = token; store.user = user;
    if (token) { localStorage.setItem("shopbd_token", token); localStorage.setItem("shopbd_user", JSON.stringify(user)); }
    else { localStorage.removeItem("shopbd_token"); localStorage.removeItem("shopbd_user"); }
    store.emit();
  },
  logout() { store.setAuth(null, null); },
  get isAdmin() { return store.user?.role === "admin"; },
  setCartCount(n) { store.cartCount = Math.max(0, Number(n) || 0); store.emit(); },
  setTheme(t) {
    store.theme = t; localStorage.setItem("shopbd_theme", t);
    document.documentElement.setAttribute("data-theme", t); store.emit();
  },
  toggleTheme() { store.setTheme(store.theme === "dark" ? "light" : "dark"); },
  setCoupon(c) {
    store.coupon = c;
    if (c) sessionStorage.setItem("shopbd_coupon", JSON.stringify(c));
    else sessionStorage.removeItem("shopbd_coupon");
  },
  saveWishlist() { localStorage.setItem("shopbd_wishlist", JSON.stringify([...store.wishlist])); store.emit(); },
};
document.documentElement.setAttribute("data-theme", store.theme);
