function logger(req, res, startedAt) {
  if (process.env.NODE_ENV === "test") return;
  console.log(new Date().toISOString(), req.method, req.url, res.statusCode, Date.now() - startedAt + "ms");
}
module.exports = { logger };
