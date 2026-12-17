const { badRequest } = require("../utils/httpError");
function ensureObject(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw badRequest("JSON object body is required");
  return body;
}
function pick(body, fields) {
  const out = {};
  for (const f of fields) if (body[f] !== undefined) out[f] = body[f];
  return out;
}
module.exports = { ensureObject, pick };
