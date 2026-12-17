module.exports = {
  ORDER_STATUSES: ["pending", "confirmed", "shipped", "delivered", "cancelled"],
  STATUS_FLOW: {
    pending: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  },
  PAYMENT_METHODS: ["bKash", "Nagad", "COD", "Card"],
  DELIVERY: { dhaka: 60, outside: 120, freeThreshold: 2000 },
  LOW_STOCK_THRESHOLD: 10,
  CURRENCY: "BDT",
};
