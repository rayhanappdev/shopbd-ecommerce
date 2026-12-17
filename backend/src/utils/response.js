function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(body) });
  res.end(body);
}
const ok = (res, data, status = 200) => sendJson(res, status, { success: true, data });
const fail = (res, status, message, details) =>
  sendJson(res, status, { success: false, error: message, message, ...(details ? { details } : {}) });
module.exports = { sendJson, ok, fail };
