import { api, listOf } from "../api.js";
import { store } from "../store.js";
import { esc, toast, emptyState, setLoading, formatDate } from "../utils.js";
import { productGrid } from "../components/productCard.js";
import { refreshCartCount } from "../components/cartDrawer.js";

export async function renderAccount(el, params = {}) {
  const tab = params.tab || (store.user ? "profile" : "login");
  if (!store.user && tab !== "register") return renderAuth(el, "login");
  if (!store.user) return renderAuth(el, "register");
  const u = store.user;
  el.innerHTML = '<div class="container page-pad">' +
    '<div class="profile-head"><div class="avatar">' + esc((u.name || "U").trim()[0]?.toUpperCase() || "U") + "</div>" +
    "<div><h1 style=\"font-size:1.6rem\">Assalamu Alaikum, " + esc(u.name || "Customer") + "! 👋</h1>" +
    '<p style="color:#c9ecdb">' + esc(u.email || "") + (u.phone ? " • " + esc(u.phone) : "") +
    ' &nbsp;<span class="badge" style="background:rgba(255,255,255,.22);color:#fff">' + esc(u.role || "customer") + "</span></p></div>" +
    '<button class="btn btn-outline" id="logout-btn" style="margin-left:auto;border-color:#fff;color:#fff">Logout</button></div>' +
    '<div class="tabs">' +
      [["profile","👤 Profile"],["orders","📦 My Orders"],["wishlist","❤️ Wishlist"]].map(([t, l]) =>
        '<button class="tab-btn' + (tab === t ? " active" : "") + '" data-tab="' + t + '">' + l + "</button>").join("") +
      (store.isAdmin ? '<a class="tab-btn" href="#/admin" style="text-decoration:none">🛠️ Admin Panel</a>' : "") +
    '</div><div id="account-body"></div></div>';
  el.querySelector("#logout-btn").onclick = async () => {
    store.logout(); await refreshCartCount(); toast("Logout hoyeche. Abar ashben! 👋"); location.hash = "#/";
  };
  el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => {
    if (b.dataset.tab === "orders") location.hash = "#/orders";
    else renderAccount(el, { tab: b.dataset.tab });
  });
  const body = el.querySelector("#account-body");
  if (tab === "wishlist") return renderWishlist(body);
  body.innerHTML = '<div class="card" style="padding:1.6rem;max-width:640px"><h3>👤 Profile Information</h3>' +
    '<div class="form-grid mt"><div><label>Name</label><input value="' + esc(u.name || "") + '" disabled></div>' +
    '<div><label>Email</label><input value="' + esc(u.email || "") + '" disabled></div>' +
    '<div><label>Phone</label><input value="' + esc(u.phone || "—") + '" disabled></div>' +
    '<div><label>Member since</label><input value="' + esc(u.createdAt ? formatDate(u.createdAt) : "—") + '" disabled></div></div>' +
    '<p class="muted small mt">Profile update korte customer care-e jogajog korun: support@shopbd.bd</p>' +
    '<div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-top:1rem"><a class="btn btn-primary" href="#/orders">📦 Track Orders</a>' +
    '<a class="btn btn-outline" href="#/shop">🛍️ Continue Shopping</a></div></div>';
}
async function renderWishlist(body) {
  body.innerHTML = '<div class="spinner"></div>';
  let items = [];
  try {
    const data = await api.wishlist();
    items = listOf(data, ["items", "products", "wishlist"]).map((i) => i.product || i);
    store.wishlist = new Set(items.map((p) => String(p.id))); store.saveWishlist();
  } catch (e) {
    if (e.status !== 401) toast(e.message, "warn");
    items = [];
  }
  if (!items.length && store.wishlist.size) {
    // Local fallback: resolve saved ids one by one
    const fetched = await Promise.allSettled([...store.wishlist].map((id) => api.product(id)));
    items = fetched.filter((r) => r.status === "fulfilled").map((r) => r.value?.product || r.value).filter(Boolean);
  }
  body.innerHTML = items.length ? productGrid(items)
    : emptyState("🤍", "Wishlist khali", "Pochonder ponne ❤️ chap dile ekhane joma hobe.", "#/shop", "Browse Products");
}
function renderAuth(el, mode) {
  const isLogin = mode === "login";
  el.innerHTML = '<div class="container page-pad"><div class="auth-wrap"><div class="auth-card">' +
    '<div class="center"><span style="font-size:3rem">🛍️</span><h1 style="font-size:1.7rem">' +
    (isLogin ? "Welcome Back!" : "Account Khulun") + "</h1>" +
    '<p class="muted">' + (isLogin ? "Login kore order track korun, wishlist dekhun." : "1 minute-e free account — offer ar order tracking shohoj hobe.") + "</p></div>" +
    '<div class="tabs" style="justify-content:center;margin-top:1.2rem">' +
      '<button class="tab-btn' + (isLogin ? " active" : "") + '" data-mode="login">Login</button>' +
      '<button class="tab-btn' + (!isLogin ? " active" : "") + '" data-mode="register">Register</button></div>' +
    '<form id="auth-form">' +
      (isLogin ? "" : '<div><label for="auth-name">Full name *</label><input id="auth-name" required placeholder="Apnar naam"></div>' +
        '<div><label for="auth-phone">Mobile number</label><input id="auth-phone" pattern="01[3-9][0-9]{8}" title="01XXXXXXXXX format-e din" placeholder="01XXXXXXXXX"></div>') +
      '<div><label for="auth-email">Email *</label><input id="auth-email" type="email" required placeholder="you@email.com"></div>' +
      '<div><label for="auth-password">Password *</label><input id="auth-password" type="password" required minlength="6" placeholder="••••••••"></div>' +
      '<button class="btn btn-primary btn-block" type="submit" style="padding:.85rem">' + (isLogin ? "Login →" : "Create Account →") + "</button>" +
    "</form>" +
    '<div class="demo-box"><b>🧪 Demo accounts</b><br>' +
      'Customer: <button type="button" data-demo="demo@shopbd.bd|demo123">demo@shopbd.bd / demo123</button><br>' +
      'Admin: <button type="button" data-demo="admin@shopbd.bd|admin123">admin@shopbd.bd / admin123</button>' +
      '<br><span class="muted">Click korlei form-e boshe jabe.</span></div>' +
    "</div></div></div>";
  el.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => renderAuth(el, b.dataset.mode));
  el.querySelectorAll("[data-demo]").forEach((b) => b.onclick = () => {
    const [email, password] = b.dataset.demo.split("|");
    if (!isLogin) { renderAuth(el, "login"); setTimeout(() => fillDemo(el, email, password), 0); }
    else fillDemo(el, email, password);
  });
  el.querySelector("#auth-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    setLoading(btn, true, isLogin ? "Login hocche…" : "Account toiri hocche…");
    const email = el.querySelector("#auth-email").value.trim();
    const password = el.querySelector("#auth-password").value;
    try {
      const data = isLogin
        ? await api.login({ email, password })
        : await api.register({ name: el.querySelector("#auth-name").value.trim(), email, password,
            phone: el.querySelector("#auth-phone").value.trim() || undefined });
      const token = data?.token, user = data?.user || data;
      if (!token) throw new Error("Login response-e token pawa gelo na.");
      store.setAuth(token, user);
      await refreshCartCount();
      toast(isLogin ? "Welcome back, " + (user?.name || "") + "! 👋" : "Account toiri hoyeche! 🎉");
      location.hash = user?.role === "admin" ? "#/admin" : "#/account";
    } catch (err) { toast(err.message, "error"); setLoading(btn, false); }
  };
}
function fillDemo(el, email, password) {
  const e = el.querySelector("#auth-email"), p = el.querySelector("#auth-password");
  if (e) e.value = email; if (p) p.value = password;
  toast("Demo login bosano hoyeche — Login chap din", "warn");
}
