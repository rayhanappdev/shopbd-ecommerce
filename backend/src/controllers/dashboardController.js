const svc = require("../services/dashboardService");
const { ok } = require("../utils/response");
module.exports = { stats: (ctx) => ok(ctx.res, svc.stats()) };
