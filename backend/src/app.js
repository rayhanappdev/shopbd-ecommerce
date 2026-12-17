const http = require("http");
const fs = require("fs");
const path = require("path");
const router = require("./routes/router");
const { attachUser } = require("./middleware/auth");
const { logger } = require("./middleware/logger");
const { fail } = require("./utils/response");
const { HttpError } = require("./utils/httpError");

const FRONTEND_DIR = path.resolve(__dirname, "../../frontend");
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp" };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 1024 * 1024) reject(new HttpError(413, "Request body too large")); else chunks.push(c); });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new HttpError(400, "Invalid JSON body")); }
    });
    req.on("error", reject);
  });
}
function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = path.resolve(FRONTEND_DIR, rel);
  if (!filePath.startsWith(FRONTEND_DIR)) return false;
  const target = fs.existsSync(filePath) && fs.statSync(filePath).isFile()
    ? filePath
    : path.join(FRONTEND_DIR, "index.html"); // SPA fallback
  if (!fs.existsSync(target)) return false;
  res.writeHead(200, { "Content-Type": MIME[path.extname(target)] || "application/octet-stream" });
  fs.createReadStream(target).pipe(res);
  return true;
}
function createApp() {
  return http.createServer(async (req, res) => {
    const startedAt = Date.now();
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-session-id");
    res.on("finish", () => logger(req, res, startedAt));
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = url.pathname.length > 1 ? url.pathname.replace(/\/$/, "") : url.pathname;
      if (!pathname.startsWith("/api")) {
        if (req.method === "GET" && serveStatic(req, res, pathname)) return;
        return fail(res, 404, "Not found");
      }
      const body = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) ? await readBody(req) : {};
      const ctx = {
        req, res, pathname, body,
        query: Object.fromEntries(url.searchParams.entries()),
        params: {}, user: null,
        sessionId: req.headers["x-session-id"] || null,
      };
      attachUser(ctx);
      const handled = await router.dispatch(ctx);
      if (!handled) return fail(res, 404, "API route not found: " + req.method + " " + pathname);
    } catch (err) {
      if (res.headersSent) return res.end();
      if (err instanceof HttpError) return fail(res, err.status, err.message, err.details);
      console.error(err);
      return fail(res, 500, "Internal server error");
    }
  });
}
module.exports = { createApp };
