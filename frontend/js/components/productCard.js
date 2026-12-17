import { esc, formatBDT, stars, discountPct, gradientOf, emojiOf } from "../utils.js";
import { store } from "../store.js";

export function productCard(p) {
  const pct = discountPct(p);
  const inWish = store.wishlist.has(String(p.id));
  const out = Number(p.stock) <= 0;
  return '<article class="product-card">' +
    '<button class="wish-btn' + (inWish ? " active" : "") + '" data-action="wishlist" data-id="' + esc(p.id) + '" aria-label="Add to wishlist" title="Wishlist">' + (inWish ? "❤️" : "🤍") + "</button>" +
    '<a class="product-visual" href="#/product/' + esc(p.id) + '" style="background:' + esc(gradientOf(p)) + '">' +
      (pct ? '<span class="discount-tag">-' + pct + "% OFF</span>" : "") +
      (p.flashDeal ? '<span class="discount-tag" style="top:42px;background:#f59e0b">⚡ Flash Deal</span>' : "") +
      "<span>" + esc(emojiOf(p)) + "</span></a>" +
    '<div class="product-body">' +
      '<span class="product-cat">' + esc(p.category || "General") + (p.brand ? " • " + esc(p.brand) : "") + "</span>" +
      '<a class="product-name" href="#/product/' + esc(p.id) + '">' + esc(p.name) + "</a>" +
      '<div class="product-meta">' + stars(p.rating) + " " + (Number(p.rating) || 0).toFixed(1) +
        " (" + (p.ratingCount || 0) + ")" + (p.sold ? " • " + p.sold + " sold" : "") + "</div>" +
      '<div><span class="price">' + formatBDT(p.price) + "</span>" +
        (pct ? '<span class="old-price">' + formatBDT(p.oldPrice) + "</span>" : "") + "</div>" +
      (out ? '<span class="stock-low">Out of stock</span>'
           : Number(p.stock) <= 5 ? '<span class="stock-low">🔥 Only ' + p.stock + " left!</span>"
           : '<span class="stock-ok">In stock</span>') +
      '<div class="product-foot"><button class="btn btn-primary btn-block" data-action="add-cart" data-id="' + esc(p.id) + '"' +
        (out ? " disabled" : "") + ">🛒 " + (out ? "Out of Stock" : "Add to Cart") + "</button></div>" +
    "</div></article>";
}
export const productGrid = (items) => '<div class="product-grid">' + items.map(productCard).join("") + "</div>";
