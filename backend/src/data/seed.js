const { store, resetStore } = require("./store");
const { hashPassword } = require("../utils/password");
const { slugify } = require("../utils/id");

// [name, category, brand, price, oldPrice, stock, rating, sold, emoji, gradient, flash, featured, unit]
const RAW = [
  ["Wireless Bluetooth Earbuds Pro","electronics","SoundBD",2499,3999,64,4.6,1830,"🎧",["#6366f1","#a855f7"],1,1,"pair"],
  ["Smart Watch Series 8 AMOLED","electronics","TechNova",4599,6999,38,4.7,1210,"⌚",["#0ea5e9","#22d3ee"],1,1,"piece"],
  ["20000mAh Fast Power Bank","electronics","ChargeX",1799,2599,120,4.5,3420,"🔋",["#f59e0b","#ef4444"],0,1,"piece"],
  ["Mechanical RGB Gaming Keyboard","electronics","KeyForge",3850,5200,27,4.8,640,"⌨️",["#8b5cf6","#ec4899"],0,0,"piece"],
  ["4K Action Camera Waterproof","electronics","GoVision",8999,12999,15,4.4,310,"📷",["#14b8a6","#0ea5e9"],1,0,"piece"],
  ["Portable Bluetooth Speaker","electronics","SoundBD",1599,2299,85,4.3,980,"🔊",["#f97316","#facc15"],0,0,"piece"],
  ["Men's Premium Cotton Panjabi","fashion","DeshiStyle",1899,2799,52,4.7,760,"👕",["#059669","#84cc16"],1,1,"piece"],
  ["Women's Jamdani Saree","fashion","Nakshi",5499,7999,18,4.9,290,"🥻",["#db2777","#f59e0b"],0,1,"piece"],
  ["Running Sneakers AirFlex","fashion","StrideX",3299,4799,44,4.5,1120,"👟",["#2563eb","#06b6d4"],1,1,"pair"],
  ["Leather Wallet RFID Safe","fashion","UrbanHide",899,1399,96,4.4,1540,"👛",["#92400e","#d97706"],0,0,"piece"],
  ["Kids' Eid Party Dress","fashion","ChotoMela",1499,2199,33,4.6,410,"👗",["#ec4899","#a78bfa"],0,0,"piece"],
  ["Organic Miniket Rice 5kg","grocery","KrishiFresh",425,480,200,4.8,5210,"🍚",["#65a30d","#a3e635"],0,1,"5 kg bag"],
  ["Pure Mustard Oil 1L","grocery","GhaniPure",340,395,150,4.7,2890,"🫒",["#eab308","#84cc16"],1,0,"1 litre"],
  ["Sundarbans Raw Honey 500g","grocery","BonMou",650,850,47,4.9,870,"🍯",["#d97706","#fbbf24"],0,1,"500 g jar"],
  ["Fresh Hilsa Fish 1kg","grocery","NodiFresh",1850,2200,22,4.6,530,"🐟",["#0284c7","#2dd4bf"],1,0,"1 kg"],
  ["Assorted Dry Fruits 500g","grocery","KrishiFresh",780,990,68,4.5,1190,"🥜",["#b45309","#f59e0b"],0,0,"500 g pack"],
  ["Non-Stick Cookware Set 8pc","home","RannaGhor",4299,5999,25,4.6,720,"🍳",["#475569","#94a3b8"],1,1,"set"],
  ["Cotton Bedsheet King Size","home","GhorSaj",1699,2499,58,4.4,930,"🛏️",["#7c3aed","#c084fc"],0,0,"piece"],
  ["LED Table Lamp Eye-Care","home","AloBD",1150,1699,74,4.5,610,"💡",["#facc15","#fb923c"],0,0,"piece"],
  ["Electric Kettle 1.8L Steel","home","RannaGhor",1450,1999,8,4.3,1340,"🫖",["#64748b","#38bdf8"],0,1,"piece"],
  ["Vitamin C Brightening Serum","beauty","GlowBD",890,1290,88,4.6,2210,"✨",["#fb7185","#fbbf24"],1,1,"30 ml"],
  ["Herbal Aloe Vera Face Wash","beauty","Naturelle",320,450,140,4.4,3120,"🧴",["#22c55e","#a3e635"],0,0,"150 ml"],
  ["Matte Lipstick Set of 6","beauty","GlowBD",990,1490,41,4.5,860,"💄",["#e11d48","#fb7185"],0,0,"set"],
  ["Cricket Bat Kashmir Willow","sports","KhelaBD",2750,3600,19,4.7,450,"🏏",["#16a34a","#eab308"],1,1,"piece"],
  ["Adjustable Dumbbell 10kg Pair","sports","FitDesh",3499,4599,16,4.6,380,"🏋️",["#334155","#f97316"],0,0,"pair"],
  ["Yoga Mat Anti-Skid 6mm","sports","FitDesh",750,1100,92,4.4,1470,"🧘",["#0d9488","#5eead4"],0,1,"piece"],
  ["Football Size 5 Pro","sports","KhelaBD",1250,1750,57,4.5,690,"⚽",["#15803d","#fef08a"],0,0,"piece"],
];
const CATEGORIES = [
  ["electronics","Electronics","📱",["#6366f1","#06b6d4"]],
  ["fashion","Fashion","👗",["#ec4899","#f59e0b"]],
  ["grocery","Grocery","🛒",["#22c55e","#a3e635"]],
  ["home","Home & Living","🏠",["#f97316","#facc15"]],
  ["beauty","Beauty & Care","💄",["#fb7185","#c084fc"]],
  ["sports","Sports & Fitness","🏏",["#0ea5e9","#22c55e"]],
];
const NAMES = ["Ariful Islam","Nusrat Jahan","Tanvir Ahmed","Farhana Rahman","Mehedi Hasan","Sharmin Akter","Rakibul Islam","Priya Das"];
const DISTRICTS = ["Dhaka","Chattogram","Khulna","Rajshahi","Sylhet","Barishal","Rangpur","Cumilla"];

function seedStore() {
  resetStore();
  const now = Date.now();
  const day = 86400000;
  store.categories = CATEGORIES.map(([slug, name, emoji, gradient], i) => ({
    id: "cat_" + (i + 1), slug, name, emoji, icon: emoji, gradient,
  }));
  store.products = RAW.map((r, i) => ({
    id: "p" + (i + 1), name: r[0], slug: slugify(r[0]), category: r[1], brand: r[2],
    price: r[3], oldPrice: r[4], compareAtPrice: r[4],
    discountPercent: Math.round((1 - r[3] / r[4]) * 100),
    stock: r[5], rating: r[6], reviewCount: 12 + ((i * 37) % 180), sold: r[7],
    emoji: r[8], icon: r[8], gradient: r[9], colors: r[9],
    flashDeal: !!r[10], featured: !!r[11], unit: r[12],
    description: r[0] + " — quality checked by ShopBD, delivered anywhere in Bangladesh with cash on delivery available.",
    tags: [r[1], r[2].toLowerCase()],
    createdAt: new Date(now - (RAW.length - i) * day).toISOString(),
  }));
  store.users = [
    { id: "u_admin", name: "ShopBD Admin", email: "admin@shopbd.bd", passwordHash: hashPassword("admin123"), role: "admin", phone: "01700000000", address: "Gulshan, Dhaka", district: "Dhaka", createdAt: new Date(now - 90 * day).toISOString() },
    { id: "u_demo", name: "Demo Customer", email: "demo@shopbd.bd", passwordHash: hashPassword("demo123"), role: "customer", phone: "01712345678", address: "House 12, Road 5, Mirpur, Dhaka", district: "Dhaka", createdAt: new Date(now - 45 * day).toISOString() },
    ...NAMES.slice(0, 6).map((name, i) => ({
      id: "u_cust" + (i + 1), name, email: "customer" + (i + 1) + "@example.bd",
      passwordHash: hashPassword("customer123"), role: "customer",
      phone: "018" + String(10000000 + i * 111111), address: "Road " + (i + 2) + ", " + DISTRICTS[i],
      district: DISTRICTS[i], createdAt: new Date(now - (40 - i * 5) * day).toISOString(),
    })),
  ];
  const in30 = new Date(now + 30 * day).toISOString();
  store.coupons = [
    { id: "cpn_1", code: "WELCOME10", type: "percent", value: 10, minSpend: 0, maxDiscount: 1000, active: true, expiresAt: in30, usageLimit: 1000, usedCount: 42, description: "10% off (up to ৳1,000)" },
    { id: "cpn_2", code: "EID500", type: "flat", value: 500, minSpend: 3000, maxDiscount: 500, active: true, expiresAt: in30, usageLimit: 500, usedCount: 18, description: "Flat ৳500 off on orders over ৳3,000" },
    { id: "cpn_3", code: "FREEDEL", type: "free_delivery", value: 0, minSpend: 0, maxDiscount: 0, active: true, expiresAt: in30, usageLimit: 1000, usedCount: 27, description: "Free delivery anywhere in Bangladesh" },
    { id: "cpn_4", code: "OLDYEAR20", type: "percent", value: 20, minSpend: 0, maxDiscount: 500, active: true, expiresAt: new Date(now - day).toISOString(), usageLimit: 100, usedCount: 100, description: "Expired campaign (demo)" },
  ];
  // Past orders across the last 14 days so dashboard charts have real shape.
  const statuses = ["delivered","delivered","delivered","shipped","confirmed","pending"];
  const payments = ["bKash","Nagad","COD","Card"];
  let seq = 0;
  for (let d = 13; d >= 0; d--) {
    const count = 1 + ((d * 7) % 3);
    for (let k = 0; k < count; k++) {
      seq++;
      const p1 = store.products[(seq * 3) % store.products.length];
      const p2 = store.products[(seq * 5 + 2) % store.products.length];
      const items = [
        { productId: p1.id, name: p1.name, emoji: p1.emoji, price: p1.price, quantity: 1 + (seq % 2), subtotal: p1.price * (1 + (seq % 2)) },
        { productId: p2.id, name: p2.name, emoji: p2.emoji, price: p2.price, quantity: 1, subtotal: p2.price },
      ];
      const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
      const district = DISTRICTS[seq % DISTRICTS.length];
      const deliveryCharge = subtotal >= 2000 ? 0 : district === "Dhaka" ? 60 : 120;
      const created = new Date(now - d * day - k * 3600000);
      store.orders.push({
        id: "ord_" + seq, orderNumber: "SBD-" + String(10000 + seq),
        userId: seq % 3 === 0 ? "u_demo" : "u_cust" + (1 + (seq % 6)),
        customer: { name: NAMES[seq % NAMES.length], phone: "017" + String(20000000 + seq * 12345), address: "House " + seq + ", " + district, district },
        items, subtotal, discount: 0, couponCode: null, deliveryCharge,
        total: subtotal + deliveryCharge,
        paymentMethod: payments[seq % payments.length],
        status: d > 2 ? "delivered" : statuses[seq % statuses.length],
        createdAt: created.toISOString(), updatedAt: created.toISOString(),
      });
    }
  }
  store.orderSeq = seq;
  store.reviews = [
    { id: "rev_1", productId: "p1", userId: "u_demo", userName: "Demo Customer", rating: 5, comment: "Sound quality khub bhalo, delivery 2 dine peyechi.", createdAt: new Date(now - 3 * day).toISOString() },
    { id: "rev_2", productId: "p1", userId: "u_cust1", userName: NAMES[0], rating: 4, comment: "Battery backup solid for the price.", createdAt: new Date(now - 2 * day).toISOString() },
    { id: "rev_3", productId: "p12", userId: "u_cust2", userName: NAMES[1], rating: 5, comment: "Chal ekdom fresh, abar order korbo.", createdAt: new Date(now - day).toISOString() },
    { id: "rev_4", productId: "p8", userId: "u_cust3", userName: NAMES[2], rating: 5, comment: "Jamdani quality outstanding, colour same as picture.", createdAt: new Date(now - 5 * day).toISOString() },
  ];
  return store;
}
module.exports = { seedStore };
