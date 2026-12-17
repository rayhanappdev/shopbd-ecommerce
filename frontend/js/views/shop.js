import { api, productList, listOf } from "../api.js";
import { esc, toast, skeletonGrid, emptyState, debounce } from "../utils.js";
import { productGrid } from "../components/productCard.js";

export async function renderShop(el, params = {}) {
  const state = {
    q: params.q || "", category: params.category || "",
    minPrice: params.minPrice || "", maxPrice: params.maxPrice || "",
    minRating: params.minRating || "", sort: params.sort || "popular",
    flash: params.flash || "", featured: params.featured || "",
    page: Number(params.page) || 1, limit: 12,
  };
  el.innerHTML = '<div class="container page-pad">' +
    "<h1>" + (state.flash ? "⚡ Flash Deals" : state.featured ? "⭐ Featured Products" : "🛍️ Shop All Products") + "</h1>" +
    '<p class="muted mb">Filter kore apnar pochonder ponno khuje nin.</p>' +
    '<div class="shop-layout"><aside class="filters">' +
      "<h3>🎛️ Filters</h3>" +
      '<div class="filter-group"><h4>Category</h4><div id="filter-cats"><p class="muted small">Loading…</p></div></div>' +
      '<div class="filter-group"><h4>Price Range (৳)</h4><div class="price-inputs">' +
        '<input type="number" id="min-price" placeholder="Min" min="0" value="' + esc(state.minPrice) + '"><span>–</span>' +
        '<input type="number" id="max-price" placeholder="Max" min="0" value="' + esc(state.maxPrice) + '"></div>' +
        '<button class="btn btn-outline btn-sm btn-block mt" id="apply-price">Apply Price</button></div>' +
      '<div class="filter-group"><h4>Rating</h4>' +
        [4, 3, 2].map((r) => '<label class="rating-opt"><input type="radio" name="rating" value="' + r + '"' +
          (String(state.minRating) === String(r) ? " checked" : "") + '><span class="stars">' + "★".repeat(r) + "☆".repeat(5 - r) + "</span> &amp; up</label>").join("") +
        '<label class="rating-opt"><input type="radio" name="rating" value=""' + (!state.minRating ? " checked" : "") + "> All ratings</label></div>" +
      '<button class="btn btn-ghost btn-block" id="clear-filters">✕ Clear All Filters</button>' +
    "</aside>" +
    '<section><div class="shop-toolbar"><div class="grow"><input type="search" id="shop-search" placeholder="🔍 Search products, brands…" value="' + esc(state.q) + '"></div>' +
      '<label class="small" style="margin:0">Sort:</label><select id="shop-sort">' +
        [["popular","Most Popular"],["newest","Newest First"],["price_asc","Price: Low → High"],["price_desc","Price: High → Low"],["rating","Top Rated"]]
        .map(([v,l]) => '<option value="' + v + '"' + (state.sort === v ? " selected" : "") + ">" + l + "</option>").join("") +
      '</select></div><div class="active-chips" id="active-chips"></div>' +
      '<p class="muted small mb" id="result-count"></p><div id="shop-results">' + skeletonGrid(8) + '</div><div id="shop-pagination"></div>' +
    "</section></div></div>";

  const results = el.querySelector("#shop-results");
  const syncUrl = () => {
    const p = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => { if (v !== "" && v != null && !(k === "page" && v === 1) && k !== "limit") p.set(k, v); });
    history.replaceState(null, "", "#/shop" + (p.toString() ? "?" + p : ""));
  };
  const renderChips = () => {
    const chips = [];
    if (state.category) chips.push(["category", "🗂️ " + state.category]);
    if (state.q) chips.push(["q", '🔍 "' + state.q + '"']);
    if (state.flash) chips.push(["flash", "⚡ Flash Deals"]);
    if (state.featured) chips.push(["featured", "⭐ Featured"]);
    if (state.minPrice || state.maxPrice) chips.push(["price", "৳" + (state.minPrice || 0) + " – " + (state.maxPrice || "∞")]);
    if (state.minRating) chips.push(["minRating", "★ " + state.minRating + "+"]);
    el.querySelector("#active-chips").innerHTML = chips.map(([k, l]) =>
      '<button class="chip" data-chip="' + k + '">' + esc(l) + " ✕</button>").join("");
    el.querySelectorAll("[data-chip]").forEach((b) => b.onclick = () => {
      const k = b.dataset.chip;
      if (k === "price") { state.minPrice = ""; state.maxPrice = ""; el.querySelector("#min-price").value = ""; el.querySelector("#max-price").value = ""; }
      else state[k] = "";
      if (k === "q") el.querySelector("#shop-search").value = "";
      state.page = 1; load(); markCats();
    });
  };
  let categories = [];
  const markCats = () => {
    el.querySelector("#filter-cats").innerHTML =
      '<button class="filter-cat' + (!state.category ? " active" : "") + '" data-cat="">🌐 All Categories</button>' +
      categories.map((c) => '<button class="filter-cat' + (state.category === c.name ? " active" : "") + '" data-cat="' + esc(c.name) + '">' +
        "<span>" + esc(c.emoji || "🗂️") + " " + esc(c.name) + '</span><span class="badge badge-gray">' + (c.count ?? 0) + "</span></button>").join("");
    el.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { state.category = b.dataset.cat; state.page = 1; markCats(); load(); });
  };
  try { categories = listOf(await api.categories(), ["categories", "items"]); }
  catch (e) { toast(e.message, "error"); }
  markCats();

  async function load() {
    syncUrl(); renderChips();
    results.innerHTML = skeletonGrid(8);
    try {
      const data = productList(await api.products({
        q: state.q, category: state.category, minPrice: state.minPrice, maxPrice: state.maxPrice,
        minRating: state.minRating, sort: state.sort, page: state.page, limit: state.limit,
        flash: state.flash, featured: state.featured,
      }));
      el.querySelector("#result-count").textContent = data.total + " product" + (data.total === 1 ? "" : "s") + " found";
      results.innerHTML = data.items.length ? productGrid(data.items)
        : emptyState("🔍", "Kono ponno pawa gelo na", "Filter change kore abar try korun.", "#/shop", "Clear & Browse All");
      renderPagination(data.page, data.pages);
    } catch (e) {
      results.innerHTML = emptyState("⚠️", "Products load failed", e.message);
      el.querySelector("#shop-pagination").innerHTML = "";
    }
  }
  function renderPagination(page, pages) {
    const box = el.querySelector("#shop-pagination");
    if (pages <= 1) { box.innerHTML = ""; return; }
    let html = '<div class="pagination"><button data-pg="' + (page - 1) + '"' + (page <= 1 ? " disabled" : "") + ">‹ Prev</button>";
    for (let i = 1; i <= pages; i++) {
      if (pages > 7 && i > 2 && i < pages - 1 && Math.abs(i - page) > 1) { if (!html.endsWith("…")) html += "<span>…</span>"; continue; }
      html += '<button data-pg="' + i + '" class="' + (i === page ? "active" : "") + '">' + i + "</button>";
    }
    html += '<button data-pg="' + (page + 1) + '"' + (page >= pages ? " disabled" : "") + ">Next ›</button></div>";
    box.innerHTML = html;
    box.querySelectorAll("[data-pg]").forEach((b) => b.onclick = () => {
      state.page = Number(b.dataset.pg); load(); window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  el.querySelector("#shop-search").addEventListener("input", debounce((e) => { state.q = e.target.value.trim(); state.page = 1; load(); }));
  el.querySelector("#shop-sort").onchange = (e) => { state.sort = e.target.value; state.page = 1; load(); };
  el.querySelector("#apply-price").onclick = () => {
    state.minPrice = el.querySelector("#min-price").value; state.maxPrice = el.querySelector("#max-price").value;
    state.page = 1; load();
  };
  el.querySelectorAll('input[name="rating"]').forEach((r) => r.onchange = () => { state.minRating = r.value; state.page = 1; load(); });
  el.querySelector("#clear-filters").onclick = () => { location.hash = "#/shop"; };
  await load();
}
