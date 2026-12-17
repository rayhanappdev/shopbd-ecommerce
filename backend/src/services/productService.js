const productModel = require("../models/productModel");
const reviewModel = require("../models/reviewModel");
const { parsePagination, paginate } = require("../utils/pagination");
const { notFound, badRequest } = require("../utils/httpError");
const { requireFields, assertNonNegativeNumber } = require("../utils/validators");
const { nextId, slugify } = require("../utils/id");
const { LOW_STOCK_THRESHOLD } = require("../config/constants");

function listProducts(query = {}) {
  let items = [...productModel.all()];
  const q = String(query.q || query.search || "").trim().toLowerCase();
  if (q) items = items.filter((p) => (p.name + " " + p.brand + " " + p.category + " " + (p.tags || []).join(" ")).toLowerCase().includes(q));
  if (query.category) { const cat = String(query.category).toLowerCase().replace(/\s+/g, "-"); items = items.filter((p) => p.category.toLowerCase() === cat); }
  if (query.minPrice !== undefined && query.minPrice !== "") items = items.filter((p) => p.price >= Number(query.minPrice));
  if (query.maxPrice !== undefined && query.maxPrice !== "") items = items.filter((p) => p.price <= Number(query.maxPrice));
  if (query.minRating) items = items.filter((p) => p.rating >= Number(query.minRating));
  if (query.flash === "1" || query.flash === "true") items = items.filter((p) => p.flashDeal);
  if (query.featured === "1" || query.featured === "true") items = items.filter((p) => p.featured);
  const sort = query.sort || "popular";
  const by = {
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating,
    popular: (a, b) => b.sold - a.sold,
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  };
  items.sort(by[sort] || by.popular);
  const { page, limit } = parsePagination(query);
  const result = paginate(items, page, limit);
  return { ...result, products: result.items };
}
function getProduct(id) {
  const product = productModel.byId(id);
  if (!product) throw notFound("Product not found");
  const reviews = reviewModel.forProduct(product.id);
  const related = productModel.all().filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  return { ...product, reviews, related };
}
function normalize(data, existing = {}) {
  const price = Number(data.price ?? existing.price);
  const oldPrice = Number(data.oldPrice ?? data.compareAtPrice ?? existing.oldPrice ?? price);
  return {
    name: String(data.name ?? existing.name).trim(),
    slug: slugify(data.name ?? existing.name),
    category: data.category ?? existing.category,
    brand: data.brand ?? existing.brand ?? "ShopBD",
    price, oldPrice, compareAtPrice: oldPrice,
    discountPercent: oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0,
    stock: Math.max(0, parseInt(data.stock ?? existing.stock ?? 0, 10) || 0),
    rating: Number(data.rating ?? existing.rating ?? 0),
    reviewCount: Number(data.reviewCount ?? existing.reviewCount ?? 0),
    sold: Number(data.sold ?? existing.sold ?? 0),
    emoji: data.emoji ?? data.icon ?? existing.emoji ?? "🛍️",
    icon: data.emoji ?? data.icon ?? existing.icon ?? "🛍️",
    gradient: data.gradient ?? data.colors ?? existing.gradient ?? ["#6366f1", "#06b6d4"],
    colors: data.gradient ?? data.colors ?? existing.colors ?? ["#6366f1", "#06b6d4"],
    flashDeal: !!(data.flashDeal ?? existing.flashDeal),
    featured: !!(data.featured ?? existing.featured),
    unit: data.unit ?? existing.unit ?? "piece",
    description: data.description ?? existing.description ?? "",
    tags: data.tags ?? existing.tags ?? [],
  };
}
function createProduct(data) {
  requireFields(data, ["name", "category", "price"]);
  assertNonNegativeNumber(data.price, "price");
  if (!productModel.categoryBySlug(data.category)) throw badRequest("Unknown category: " + data.category);
  const product = { id: nextId("p"), ...normalize(data), createdAt: new Date().toISOString() };
  return productModel.insert(product);
}
function updateProduct(id, data) {
  const product = productModel.byId(id);
  if (!product) throw notFound("Product not found");
  if (data.category && !productModel.categoryBySlug(data.category)) throw badRequest("Unknown category: " + data.category);
  if (data.price !== undefined) assertNonNegativeNumber(data.price, "price");
  Object.assign(product, normalize(data, product));
  return product;
}
function deleteProduct(id) {
  const product = productModel.byId(id);
  if (!product) throw notFound("Product not found");
  productModel.remove(product.id);
  return { deleted: true, id: product.id };
}
function adjustStock(id, delta) {
  const product = productModel.byId(id);
  if (!product) throw notFound("Product not found");
  product.stock = Math.max(0, product.stock + delta);
  return product;
}
const lowStock = (threshold = LOW_STOCK_THRESHOLD) =>
  productModel.all().filter((p) => p.stock <= threshold).sort((a, b) => a.stock - b.stock);
function listCategories() {
  return productModel.categories().map((c) => ({
    ...c, productCount: productModel.all().filter((p) => p.category === c.slug).length,
  }));
}
module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct, adjustStock, lowStock, listCategories };
