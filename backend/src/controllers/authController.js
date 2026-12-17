const svc = require("../services/authService");
const userModel = require("../models/userModel");
const { ok } = require("../utils/response");
module.exports = {
  register: (ctx) => ok(ctx.res, svc.register(ctx.body), 201),
  login: (ctx) => ok(ctx.res, svc.login(ctx.body)),
  me: (ctx) => ok(ctx.res, userModel.sanitize(ctx.user)),
  updateMe: (ctx) => ok(ctx.res, svc.updateProfile(ctx.user.id, ctx.body)),
};
