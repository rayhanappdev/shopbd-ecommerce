const reviewModel = require("../models/reviewModel");
const productModel = require("../models/productModel");
const { notFound, badRequest } = require("../utils/httpError");
const { nextId } = require("../utils/id");
function addReview(user, productId, data) {
  const product = productModel.byId(productId);
  if (!product) throw notFound("Product not found");
  const rating = Number(data.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw badRequest("rating must be an integer between 1 and 5");
  if (!data.comment || !String(data.comment).trim()) throw badRequest("comment is required");
  const review = {
    id: nextId("rev"), productId: product.id, userId: user.id, userName: user.name,
    rating, comment: String(data.comment).trim(), createdAt: new Date().toISOString(),
  };
  reviewModel.insert(review);
  const all = reviewModel.forProduct(product.id);
  // Blend seeded aggregate with stored reviews so the displayed rating moves sensibly.
  const seededCount = Math.max(0, (product.reviewCount || 0) - (all.length - 1));
  const total = product.rating * seededCount + all.reduce((s, r) => s + r.rating, 0);
  product.reviewCount = seededCount + all.length;
  product.rating = Math.round((total / Math.max(1, product.reviewCount)) * 10) / 10;
  return { review, productRating: product.rating, reviewCount: product.reviewCount };
}
const listReviews = (productId) => reviewModel.forProduct(productId);
module.exports = { addReview, listReviews };
