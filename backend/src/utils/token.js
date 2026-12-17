const crypto = require("crypto");
const env = require("../config/env");
const b64url = (buf) => Buffer.from(buf).toString("base64url");
function sign(payload) {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + env.tokenTtlSeconds }));
  const sig = crypto.createHmac("sha256", env.jwtSecret).update(header + "." + body).digest("base64url");
  return header + "." + body + "." + sig;
}
function verify(token) {
  if (!token || token.split(".").length !== 3) return null;
  const [header, body, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", env.jwtSecret).update(header + "." + body).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}
module.exports = { sign, verify };
