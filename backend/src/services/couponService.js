const couponModel = require("../models/couponModel");
const { badRequest, notFound } = require("../utils/httpError");
const { requireFields } = require("../utils/validators");
const { nextId } = require("../utils/id");
const { roundMoney } = require("../utils/money");

function evaluate(code, subtotal) {
  const coupon = couponModel.byCode(code);
  if (!coupon) throw badRequest("Invalid coupon code");
  if (!coupon.active) throw badRequest("This coupon is not active");
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) throw badRequest("This coupon has expired");
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw badRequest("This coupon usage limit has been reached");
  if (subtotal < (coupon.minSpend || 0))
    throw badRequest("Coupon " + coupon.code + " requires a minimum spend of ৳" + coupon.minSpend);
  let discount = 0;
  if (coupon.type === "percent") discount = Math.min(roundMoney(subtotal * coupon.value / 100), coupon.maxDiscount || Infinity);
  else if (coupon.type === "flat") discount = Math.min(coupon.value, subtotal);
  return { coupon, discount, freeDelivery: coupon.type === "free_delivery" };
}
function validateCoupon(code, subtotal = 0) {
  if (!code) throw badRequest("couponCode is required");
  const { coupon, discount, freeDelivery } = evaluate(code, Number(subtotal) || 0);
  return { valid: true, code: coupon.code, type: coupon.type, value: coupon.value, discount, freeDelivery, description: coupon.description, minSpend: coupon.minSpend };
}
const listCoupons = () => couponModel.all();
function createCoupon(data) {
  requireFields(data, ["code", "type", "value"]);
  if (!["percent", "flat", "free_delivery"].includes(data.type)) throw badRequest("type must be percent, flat or free_delivery");
  const code = String(data.code).trim().toUpperCase();
  if (couponModel.byCode(code)) throw badRequest("Coupon code already exists");
  const coupon = {
    id: nextId("cpn"), code, type: data.type, value: Number(data.value) || 0,
    minSpend: Number(data.minSpend) || 0, maxDiscount: Number(data.maxDiscount) || 0,
    active: data.active !== false,
    expiresAt: data.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString(),
    usageLimit: Number(data.usageLimit) || 1000, usedCount: 0,
    description: data.description || code,
  };
  return couponModel.insert(coupon);
}
function updateCoupon(id, data) {
  const coupon = couponModel.byId(id) || couponModel.byCode(id);
  if (!coupon) throw notFound("Coupon not found");
  for (const f of ["type","value","minSpend","maxDiscount","active","expiresAt","usageLimit","description"])
    if (data[f] !== undefined) coupon[f] = ["value","minSpend","maxDiscount","usageLimit"].includes(f) ? Number(data[f]) : data[f];
  if (data.code) coupon.code = String(data.code).trim().toUpperCase();
  return coupon;
}
function deleteCoupon(id) {
  const coupon = couponModel.byId(id) || couponModel.byCode(id);
  if (!coupon) throw notFound("Coupon not found");
  couponModel.remove(coupon.id);
  return { deleted: true, id: coupon.id };
}
module.exports = { evaluate, validateCoupon, listCoupons, createCoupon, updateCoupon, deleteCoupon };
