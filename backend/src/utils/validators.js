const { badRequest } = require("./httpError");
function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === "");
  if (missing.length) throw badRequest("Missing required fields: " + missing.join(", "), { missing });
}
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "")); }
function assertEmail(v) { if (!isEmail(v)) throw badRequest("A valid email address is required"); }
function assertPassword(v) { if (!v || String(v).length < 6) throw badRequest("Password must be at least 6 characters"); }
function assertPhone(v) {
  if (!/^(\+?880|0)1[3-9]\d{8}$/.test(String(v || "").replace(/[\s-]/g, "")))
    throw badRequest("A valid Bangladeshi mobile number is required (e.g. 01712345678)");
}
function assertPositiveInt(v, label) {
  if (!Number.isInteger(Number(v)) || Number(v) <= 0) throw badRequest(label + " must be a positive integer");
}
function assertNonNegativeNumber(v, label) {
  if (v === undefined || Number.isNaN(Number(v)) || Number(v) < 0) throw badRequest(label + " must be a non-negative number");
}
module.exports = { requireFields, isEmail, assertEmail, assertPassword, assertPhone, assertPositiveInt, assertNonNegativeNumber };
