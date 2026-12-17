export function renderFooter() {
  document.getElementById("site-footer").innerHTML =
    '<div class="footer-grid">' +
      '<div><a class="logo" href="#/" style="color:#fff"><span class="logo-icon">🛍️</span>Shop<em>BD</em></a>' +
      '<p style="margin-top:.8rem;font-size:.93rem">Bangladesh-er nijer online shop — quality ponno, sothik daam, druto delivery. ' +
      'ঢাকা থেকে টেকনাফ, সারা দেশে পৌঁছে দিই আপনার অর্ডার।</p>' +
      '<div class="pay-chips"><span>💜 bKash</span><span>🧡 Nagad</span><span>💵 COD</span><span>💳 Card</span></div></div>' +
      '<div><h4>Shop</h4><a href="#/shop">All Products</a><a href="#/shop?flash=1">Flash Deals</a>' +
      '<a href="#/shop?featured=1">Featured</a><a href="#/cart">My Cart</a></div>' +
      '<div><h4>My Account</h4><a href="#/account">Login / Register</a><a href="#/orders">Track Orders</a>' +
      '<a href="#/account?tab=wishlist">Wishlist</a><a href="#/checkout">Checkout</a></div>' +
      '<div><h4>Help &amp; Contact</h4><a href="#/account">Customer Care</a>' +
      '<p style="font-size:.93rem">📞 Hotline: 09638-000000<br>✉️ support@shopbd.bd<br>🕘 Sat–Thu, 9 AM – 10 PM</p>' +
      '<p style="font-size:.88rem;margin-top:.5rem">7-day easy return • 100% original products</p></div>' +
    "</div>" +
    '<div class="footer-bottom">© ' + new Date().getFullYear() + ' ShopBD — Made with ❤️ in Bangladesh • Prices in BDT (৳), VAT included</div>';
}
