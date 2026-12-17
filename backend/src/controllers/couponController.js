const svc = require("../services/couponService");
const { ok } = require("../utils/response");
module.exports = {
  list: (ctx) => ok(ctx.res, { items: svc.listCoupons() }),
  validate: (ctx) => ok(ctx.res, svc.validateCoupon(ctx.body.code || ctx.body.couponCode, ctx.body.subtotal)),
  create: (ctx) => ok(ctx.res, svc.createCoupon(ctx.body), 201),
  update: (ctx) => ok(ctx.res, svc.updateCoupon(ctx.params.id, ctx.body)),
  remove: (ctx) => ok(ctx.res, svc.deleteCoupon(ctx.params.id)),
};
