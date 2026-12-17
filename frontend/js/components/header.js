import { store } from "../store.js";
import { esc } from "../utils.js";

const links = [
  ["#/","Home"],["#/shop","Shop"],["#/shop?flash=1","⚡ Flash Deals"],["#/orders","My Orders"],["#/account?tab=wishlist","❤️ Wishlist"],
];
export function renderHeader() {
  const el = document.getElementById("site-header");
  const route = location.hash || "#/";
  const nav = links.map(([href, label]) =>
    '<a href="' + href + '" class="' + (route === href || (href !== "#/" && route.startsWith(href.split("?")[0])) ? "active" : "") + '">' + label + "</a>").join("") +
    (store.isAdmin ? '<a href="#/admin" class="' + (route.startsWith("#/admin") ? "active" : "") + '">🛠️ Admin</a>' : "");
  el.innerHTML =
    '<div class="header-inner">' +
      '<button class="icon-btn hamburger" id="hamburger" aria-label="Menu">☰</button>' +
      '<a class="logo" href="#/"><span class="logo-icon">🛍️</span>Shop<em>BD</em></a>' +
      '<form class="header-search" id="header-search"><input type="search" name="q" placeholder="Search products… পণ্য খুঁজুন" aria-label="Search products"><button type="submit">🔍</button></form>' +
      '<nav class="main-nav">' + nav + "</nav>" +
      '<div class="header-actions">' +
        '<button class="icon-btn" id="theme-toggle" aria-label="Toggle theme" title="Dark / Light">' + (store.theme === "dark" ? "☀️" : "🌙") + "</button>" +
        '<a class="icon-btn" href="#/account" aria-label="Account" title="' + (store.user ? esc(store.user.name || "Account") : "Login") + '">👤</a>' +
        '<button class="icon-btn" id="cart-open" aria-label="Open cart" title="Cart">🛒' +
          (store.cartCount ? '<span class="cart-badge">' + store.cartCount + "</span>" : "") + "</button>" +
      "</div></div>" +
    '<nav class="mobile-nav" id="mobile-nav">' + nav +
      '<a href="#/account">' + (store.user ? "👤 " + esc(store.user.name || "My Account") : "👤 Login / Register") + "</a>" +
      '<a href="#/cart">🛒 Cart (' + store.cartCount + ")</a></nav>";
  el.querySelector("#theme-toggle").onclick = () => store.toggleTheme();
  el.querySelector("#hamburger").onclick = () => el.querySelector("#mobile-nav").classList.toggle("open");
  el.querySelector("#cart-open").onclick = () => document.dispatchEvent(new CustomEvent("shopbd:open-cart"));
  el.querySelector("#header-search").onsubmit = (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get("q")?.toString().trim();
    location.hash = "#/shop" + (q ? "?q=" + encodeURIComponent(q) : "");
  };
}
