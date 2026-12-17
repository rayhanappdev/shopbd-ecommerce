# 🛍️ ShopBD — Full-Stack E-Commerce Platform for Bangladesh

A complete, professional e-commerce website with a full **admin dashboard**, built with **zero-dependency Node.js** on the backend and a **vanilla JavaScript SPA** on the frontend. No npm installs, no build step — clone and run.

> Author: **Md Rabbi Rayhan** · License: MIT

## ✨ Features

### Storefront
- 🏠 Home page with hero, category tiles, **flash deals with countdown**, featured products and promo banners
- 🔎 Shop page with search, category / price / rating filters, sorting and pagination
- 📦 Product detail with visual gallery, quantity picker, reviews, related products
- 🛒 Cart drawer + cart page (guest cart via session, merges with account)
- 💳 Checkout with **bKash, Nagad, Cash on Delivery and Card**, coupon codes, delivery charge rules (Dhaka ৳60 / outside ৳120, free over ৳2,000)
- 📍 Order tracking timeline, cancel order (auto restock)
- 👤 Account: register/login, profile, my orders, wishlist
- 🌙 Dark / light theme, fully responsive, toasts and loading skeletons

### Admin Dashboard
- 📊 Overview: revenue, orders, customers, average order value, sales charts (last 14 days), sales by category donut, recent orders
- 🛍️ Product management: add / edit / delete, stock control
- 🚚 Order management: status flow `pending → confirmed → shipped → delivered` / cancelled
- 👥 Customer list, 🎟️ coupon management, ⚠️ low-stock inventory alerts

### Backend
- Layered architecture: `config / utils / models / middleware / services / controllers / routes`
- HMAC-signed auth tokens, scrypt password hashing, role-based access (customer / admin)
- 37 REST endpoints, validation, proper HTTP error codes, in-memory store with rich Bangladeshi seed data (27 products, 6 categories, 27 past orders, coupons `WELCOME10`, `EID500`, `FREEDEL`)
- 23 automated tests with the built-in Node test runner

## 🚀 Run it

```bash
npm start          # http://localhost:4000  (serves API + frontend)
npm test           # backend test suite
```

Requires Node.js 18+. No dependencies to install.

### Demo accounts
| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@shopbd.bd` | `admin123` |
| Customer | `demo@shopbd.bd` | `demo123` |

## 🗂️ Project structure

```
.env.example
.gitignore
LICENSE
backend/.env.example
backend/package.json
backend/src/app.js
backend/src/config/constants.js
backend/src/config/env.js
backend/src/controllers/authController.js
backend/src/controllers/cartController.js
backend/src/controllers/categoryController.js
backend/src/controllers/couponController.js
backend/src/controllers/dashboardController.js
backend/src/controllers/orderController.js
backend/src/controllers/productController.js
backend/src/controllers/reviewController.js
backend/src/controllers/userController.js
backend/src/controllers/wishlistController.js
backend/src/data/seed.js
backend/src/data/store.js
backend/src/middleware/auth.js
backend/src/middleware/logger.js
backend/src/middleware/validate.js
backend/src/models/couponModel.js
backend/src/models/orderModel.js
backend/src/models/productModel.js
backend/src/models/reviewModel.js
backend/src/models/userModel.js
backend/src/routes/router.js
backend/src/server.js
backend/src/services/authService.js
backend/src/services/cartService.js
backend/src/services/couponService.js
backend/src/services/dashboardService.js
backend/src/services/orderService.js
backend/src/services/productService.js
backend/src/services/reviewService.js
backend/src/services/wishlistService.js
backend/src/utils/httpError.js
backend/src/utils/id.js
backend/src/utils/money.js
backend/src/utils/pagination.js
backend/src/utils/password.js
backend/src/utils/response.js
backend/src/utils/token.js
backend/src/utils/validators.js
backend/tests/shopbd.test.js
frontend/css/account.css
frontend/css/admin.css
frontend/css/base.css
frontend/css/cart.css
frontend/css/checkout.css
frontend/css/components.css
frontend/css/home.css
frontend/css/layout.css
frontend/css/product.css
frontend/css/responsive.css
frontend/css/shop.css
frontend/css/themes.css
frontend/css/variables.css
frontend/index.html
frontend/js/api.js
frontend/js/app.js
frontend/js/components/cartDrawer.js
frontend/js/components/charts.js
frontend/js/components/footer.js
frontend/js/components/header.js
frontend/js/components/modal.js
frontend/js/components/productCard.js
frontend/js/store.js
frontend/js/utils.js
frontend/js/views/account.js
frontend/js/views/admin.js
frontend/js/views/cart.js
frontend/js/views/checkout.js
frontend/js/views/home.js
frontend/js/views/notFound.js
frontend/js/views/orders.js
frontend/js/views/product.js
frontend/js/views/shop.js
package.json
```

## 🔌 API highlights

`GET /api/products` · `GET /api/products/:id` · `POST /api/auth/login` · `GET/POST /api/cart/items` · `POST /api/orders` · `PATCH /api/orders/:id/status` · `POST /api/coupons/validate` · `GET /api/dashboard/stats` · `GET /api/inventory/low-stock`

All responses use the envelope `{ "success": true, "data": ... }`.

## 📄 License

MIT © Md Rabbi Rayhan
