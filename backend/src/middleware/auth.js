const token = require("../utils/token");
const userModel = require("../models/userModel");
const { unauthorized, forbidden } = require("../utils/httpError");
function attachUser(ctx) {
  const header = ctx.req.headers.authorization || "";
  const raw = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!raw) { ctx.user = null; return; }
  const payload = token.verify(raw);
  ctx.user = payload ? userModel.byId(payload.sub) || null : null;
}
function requireAuth(ctx) { if (!ctx.user) throw unauthorized("Login required — send Authorization: Bearer <token>"); }
function requireAdmin(ctx) { requireAuth(ctx); if (ctx.user.role !== "admin") throw forbidden(); }
module.exports = { attachUser, requireAuth, requireAdmin };
