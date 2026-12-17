import { emptyState } from "../utils.js";
export function renderNotFound(el) {
  el.innerHTML = '<div class="container page-pad">' +
    emptyState("🧭", "404 — Page Pawa Gelo Na", "Apni j page-ti khujchen sheta ekhane nei. Hoyto link-ti bhul, ba page-ti sorano hoyeche.", "#/", "🏠 Back to Home") +
    '<p class="center mt"><a href="#/shop">🛍️ Shop-e jan</a> &nbsp;•&nbsp; <a href="#/shop?flash=1">⚡ Flash Deals dekhun</a></p></div>';
}
