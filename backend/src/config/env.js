module.exports = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: process.env.JWT_SECRET || "shopbd-dev-secret-change-in-production",
  tokenTtlSeconds: Number(process.env.TOKEN_TTL_SECONDS) || 7 * 24 * 3600,
  adminEmail: process.env.ADMIN_EMAIL || "admin@shopbd.bd",
};
