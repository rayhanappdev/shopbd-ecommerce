const svc = require("../services/reviewService");
const { ok } = require("../utils/response");
module.exports = {
  create: (ctx) => ok(ctx.res, svc.addReview(ctx.user, ctx.params.id, ctx.body), 201),
  list: (ctx) => ok(ctx.res, { items: svc.listReviews(ctx.params.id) }),
};
