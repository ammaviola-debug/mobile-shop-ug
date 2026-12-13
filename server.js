require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');
const { initDatabase, prepare, getSettings } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'mobileshop-ug-secret-2026',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use((req, res, next) => {
  res.locals.cart = req.session.cart || [];
  res.locals.cartCount = (req.session.cart || []).reduce((s, i) => s + i.qty, 0);
  try { res.locals.settings = getSettings(); } catch (e) {
    res.locals.settings = { site_name: 'Mobile Shop Ug', site_tagline: "Uganda's Trusted Mobile Store", logo_url: '', phone: '0760632572' };
  }
  next();
});

function requireAdmin(req, res, next) {
  if (!req.session.admin) return res.redirect('/admin/login');
  next();
}

// ========== PUBLIC ==========
app.get('/', (req, res) => {
  const products = prepare('SELECT * FROM products ORDER BY featured DESC, id DESC LIMIT 12').all();
  res.render('index', { products, page: 'home' });
});

app.get('/shop', (req, res) => {
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (req.query.brand && req.query.brand !== 'ALL') { sql += ' AND brand = ?'; params.push(req.query.brand); }
  if (req.query.condition) { sql += ' AND condition = ?'; params.push(req.query.condition); }
  if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
  if (req.query.q) {
    sql += ' AND (name LIKE ? OR brand LIKE ? OR description LIKE ?)';
    const q = `%${req.query.q}%`;
    params.push(q, q, q);
  }
  sql += ' ORDER BY id DESC';
  const products = prepare(sql).all(...params);
  res.render('shop', { products, query: req.query, page: 'shop' });
});

app.get('/product/:id', (req, res) => {
  const product = prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).send('Product not found');
  prepare('UPDATE products SET views = views + 1 WHERE id = ?').run(product.id);
  const similar = prepare(
    'SELECT * FROM products WHERE (category = ? OR brand = ?) AND id != ? ORDER BY id DESC LIMIT 8'
  ).all(product.category, product.brand, product.id);
  let specs = [];
  try { specs = product.specs ? JSON.parse(product.specs) : []; } catch (e) { specs = []; }
  res.render('product', { product, similar, specs, page: 'product' });
});

app.get('/brand/:name', (req, res) => {
  const brand = req.params.name;
  const products = prepare('SELECT * FROM products WHERE brand = ? ORDER BY id DESC').all(brand);
  res.render('brand', { brand, products, page: 'brand' });
});

app.get('/category/:name', (req, res) => {
  const slug = req.params.name;
  const map = {
    phones: { name: 'Mobile Phones', description: 'Smartphones from top brands — UK Used and Brand New.' },
    accessories: { name: 'Accessories', description: 'Cases, chargers, earphones, power banks and more.' },
    laptops: { name: 'Laptops & Desktops', description: 'MacBooks, Dell, HP, Lenovo and more.' },
    tablets: { name: 'Tablets', description: 'iPads and Android tablets.' },
    televisions: { name: 'Television Sets', description: 'Smart TVs from Samsung, LG, Hisense, Sony.' },
    repair: { name: 'Repair Spare', description: 'Spare parts and repair services.' },
    gaming: { name: 'Games & Gaming', description: 'PlayStation, Xbox and controllers.' },
    home: { name: 'Home Appliances', description: 'Fridges, fans, blenders and more.' },
    sound: { name: 'Sound Systems', description: 'Speakers and audio gear.' },
    systems: { name: 'Systems', description: 'Computer systems and electronics.' }
  };
  const info = map[slug] || { name: slug, description: `Explore our ${slug} collection.` };
  const products = prepare('SELECT * FROM products WHERE category = ? ORDER BY id DESC').all(slug);
  res.render('category', { categoryName: info.name, categoryDescription: info.description, products, page: 'category' });
});

app.get('/accessories/:type', (req, res) => {
  const type = req.params.type;
  const map = {
    'phone-covers': { name: 'Phone Covers', description: 'Protect your phone in style.' },
    'screen-protectors': { name: 'Screen Protectors', description: 'Tempered glass and film protectors.' },
    'chargers': { name: 'Chargers', description: 'Fast chargers and cables.' },
    'earphones': { name: 'Earphones', description: 'Wired and wireless earphones.' },
    'power-banks': { name: 'Power Banks', description: 'Portable power banks.' }
  };
  const info = map[type] || { name: type, description: '' };
  const term = type.replace(/-/g, ' ');
  const products = prepare(`SELECT * FROM products WHERE category = 'accessories' OR name LIKE ? OR description LIKE ? ORDER BY id DESC`)
    .all(`%${term}%`, `%${term}%`);
  res.render('category', { categoryName: info.name, categoryDescription: info.description, products, page: 'category' });
});

app.get('/games/:type', (req, res) => {
  const type = req.params.type;
  const map = {
    playstation: { name: 'PlayStation', description: 'PS5 consoles, games and accessories.' },
    xbox: { name: 'Xbox', description: 'Xbox consoles and accessories.' },
    controllers: { name: 'Controllers', description: 'Gaming controllers.' }
  };
  const info = map[type] || { name: type, description: '' };
  const products = prepare(`SELECT * FROM products WHERE category = 'gaming' OR name LIKE ? OR description LIKE ? ORDER BY id DESC`)
    .all(`%${type}%`, `%${type}%`);
  res.render('category', { categoryName: info.name, categoryDescription: info.description, products, page: 'category' });
});

app.get('/home/:type', (req, res) => {
  const type = req.params.type;
  const map = {
    fridges: { name: 'Fridges', description: 'Refrigerators and freezers.' },
    fans: { name: 'Fans', description: 'Standing and ceiling fans.' },
    blenders: { name: 'Blenders', description: 'Kitchen blenders.' }
  };
  const info = map[type] || { name: type, description: '' };
  const products = prepare(`SELECT * FROM products WHERE category = 'home' OR name LIKE ? OR description LIKE ? ORDER BY id DESC`)
    .all(`%${type}%`, `%${type}%`);
  res.render('category', { categoryName: info.name, categoryDescription: info.description, products, page: 'category' });
});

app.get('/cart', (req, res) => res.render('cart', { page: 'cart' }));

app.post('/cart/add', (req, res) => {
  const { productId, qty = 1 } = req.body;
  const product = prepare('SELECT * FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Not found' });
  if (!req.session.cart) req.session.cart = [];
  const existing = req.session.cart.find(i => i.id === product.id);
  if (existing) existing.qty += parseInt(qty);
  else req.session.cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: parseInt(qty) });
  res.json({ success: true, cartCount: req.session.cart.reduce((s, i) => s + i.qty, 0) });
});

app.post('/cart/remove', (req, res) => {
  if (req.session.cart) req.session.cart = req.session.cart.filter(i => i.id !== parseInt(req.body.productId));
  res.json({ success: true });
});

app.get('/checkout', (req, res) => {
  if (!req.session.cart || !req.session.cart.length) return res.redirect('/cart');
  const total = req.session.cart.reduce((s, i) => s + i.price * i.qty, 0);
  res.render('checkout', { total, page: 'checkout' });
});

app.post('/checkout', (req, res) => {
  const { customer_name, phone, email, address, city } = req.body;
  const cart = req.session.cart || [];
  if (!cart.length) return res.redirect('/cart');
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const result = prepare('INSERT INTO orders (customer_name, phone, email, address, city, total) VALUES (?,?,?,?,?,?)')
    .run(customer_name, phone, email || '', address, city || '', total);
  const orderId = result.lastInsertRowid;
  for (const item of cart) {
    prepare('INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES (?,?,?,?,?)')
      .run(orderId, item.id, item.name, item.price, item.qty);
    prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.qty, item.id);
  }
  req.session.cart = [];
  res.redirect('/success?order=' + orderId);
});

app.get('/success', (req, res) => res.render('success', { orderId: req.query.order, page: 'success' }));

// ========== ADMIN ==========
app.get('/admin/login', (req, res) => res.render('admin/login'));

app.post('/admin/login', (req, res) => {
  const admin = prepare('SELECT * FROM admins WHERE username = ?').get(req.body.username);
  if (admin && bcrypt.compareSync(req.body.password, admin.password)) {
    req.session.admin = admin.username;
    return res.redirect('/admin');
  }
  res.render('admin/login', { error: 'Invalid username or password' });
});

app.get('/admin/logout', (req, res) => {
  req.session.admin = null;
  res.redirect('/admin/login');
});

app.get('/admin', requireAdmin, (req, res) => {
  const products = prepare('SELECT * FROM products ORDER BY id DESC').all();
  const orders = prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 30').all();
  const totalProducts = products.length;
  const totalOrders = prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const totalRevenue = prepare('SELECT COALESCE(SUM(total),0) as s FROM orders').get().s;
  const lowStock = prepare('SELECT COUNT(*) as c FROM products WHERE stock < 5').get().c;

  // Chart data
  const byCategory = prepare('SELECT category, COUNT(*) as count FROM products GROUP BY category').all();
  const byCondition = prepare('SELECT condition, COUNT(*) as count FROM products GROUP BY condition').all();
  const byBrand = prepare('SELECT brand, COUNT(*) as count FROM products GROUP BY brand ORDER BY count DESC LIMIT 8').all();
  const recentOrders = prepare(`
    SELECT strftime('%Y-%m-%d', created_at) as day, COUNT(*) as count, SUM(total) as revenue
    FROM orders GROUP BY day ORDER BY day DESC LIMIT 14
  `).all().reverse();

  res.render('admin/dashboard', {
    products, orders,
    stats: { totalProducts, totalOrders, totalRevenue, lowStock },
    charts: { byCategory, byCondition, byBrand, recentOrders }
  });
});

app.get('/admin/products/add', requireAdmin, (req, res) => res.render('admin/add-product'));

app.post('/admin/products/add', requireAdmin, (req, res) => {
  const { name, brand, category, condition, price, original_price, image, description, stock, featured } = req.body;
  prepare(`INSERT INTO products (name, brand, category, condition, price, original_price, image, description, stock, featured, free_delivery)
    VALUES (?,?,?,?,?,?,?,?,?,?,1)`).run(
    name, brand, category, condition,
    parseInt(price), original_price ? parseInt(original_price) : null,
    image, description || '', parseInt(stock) || 10, parseInt(featured) || 0
  );
  res.redirect('/admin');
});

app.get('/admin/products/edit/:id', requireAdmin, (req, res) => {
  const product = prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.redirect('/admin');
  res.render('admin/edit-product', { product });
});

app.post('/admin/products/edit/:id', requireAdmin, (req, res) => {
  const { name, brand, category, condition, price, original_price, image, description, stock, featured } = req.body;
  prepare(`UPDATE products SET name=?, brand=?, category=?, condition=?, price=?, original_price=?, image=?, description=?, stock=?, featured=? WHERE id=?`)
    .run(name, brand, category, condition, parseInt(price), original_price ? parseInt(original_price) : null,
      image, description || '', parseInt(stock) || 0, parseInt(featured) || 0, req.params.id);
  res.redirect('/admin');
});

app.get('/admin/products/delete/:id', requireAdmin, (req, res) => {
  prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.redirect('/admin');
});

app.get('/admin/orders/:id/status', requireAdmin, (req, res) => {
  const status = req.query.status || 'pending';
  prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.redirect('/admin');
});


// Admin Settings (logo + site name)
app.get('/admin/settings', requireAdmin, (req, res) => {
  res.render('admin/settings', { settings: getSettings(), query: req.query });
});

app.post('/admin/settings', requireAdmin, (req, res) => {
  const { site_name, site_tagline, logo_url, phone } = req.body;
  const upsert = (key, value) => {
    const existing = prepare('SELECT key FROM settings WHERE key = ?').get(key);
    if (existing) prepare('UPDATE settings SET value = ? WHERE key = ?').run(value || '', key);
    else prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(key, value || '');
  };
  upsert('site_name', site_name);
  upsert('site_tagline', site_tagline);
  upsert('logo_url', logo_url);
  upsert('phone', phone);
  res.redirect('/admin/settings?saved=1');
});

initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 Mobile Shop Ug → http://localhost:${PORT}`);
    console.log(`📦 Admin → http://localhost:${PORT}/admin  (admin / admin123)\n`);
  });
}).catch(err => console.error('DB failed:', err));
