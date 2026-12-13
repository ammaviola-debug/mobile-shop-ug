const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'shop.db');
let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    db = new SQL.Database(fs.readFileSync(dbPath));
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      condition TEXT DEFAULT 'UK Used',
      price INTEGER NOT NULL,
      original_price INTEGER,
      image TEXT,
      description TEXT,
      specs TEXT,
      rating REAL DEFAULT 5.0,
      views INTEGER DEFAULT 0,
      stock INTEGER DEFAULT 10,
      free_delivery INTEGER DEFAULT 1,
      featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT NOT NULL,
      city TEXT,
      total INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  const adminCheck = db.exec("SELECT id FROM admins LIMIT 1");
  if (adminCheck.length === 0 || adminCheck[0].values.length === 0) {
    db.run("INSERT INTO admins (username, password) VALUES (?, ?)", ['admin', bcrypt.hashSync('admin123', 10)]);
    console.log('Admin: admin / admin123');
  }

  const productCheck = db.exec("SELECT COUNT(*) as c FROM products");
  if (productCheck[0].values[0][0] === 0) {
    seedProducts();
  }
  saveDatabase();
  return db;
}

function seedProducts() {
  const products = [
    // Phones
    ['iPhone 14 Pro 256GB Space Grey', 'Apple', 'phones', 'UK Used', 2450000, 2800000, 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400', 'Excellent UK Used iPhone 14 Pro 256GB.', '["6.1-inch","A16","48MP"]', 4.9, 501, 8, 1, 1],
    ['iPhone 13 128GB Midnight', 'Apple', 'phones', 'UK Used', 1350000, 1600000, 'https://images.unsplash.com/photo-1632661674596-618e45e3ca50?w=400', 'UK Used iPhone 13 in great condition.', '["6.1-inch","A15"]', 4.8, 420, 12, 1, 1],
    ['iPhone 15 128GB Black', 'Apple', 'phones', 'Brand New', 3200000, 3500000, 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400', 'Brand New iPhone 15.', '["6.1-inch","A16"]', 5.0, 210, 5, 1, 1],
    ['Samsung Galaxy S23 Ultra 256GB', 'Samsung', 'phones', 'UK Used', 2650000, 3100000, 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400', 'UK Used S23 Ultra with S Pen.', '["6.8-inch","200MP"]', 4.8, 392, 6, 1, 1],
    ['Samsung Galaxy A54 5G 128GB', 'Samsung', 'phones', 'Brand New', 950000, 1100000, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400', 'Great mid-range Samsung.', '["6.4-inch","50MP"]', 4.5, 280, 15, 1, 0],
    ['Google Pixel 8 Pro 128GB', 'Google Pixel', 'phones', 'Brand New', 2950000, 3300000, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400', 'Pixel 8 Pro with AI camera.', '["6.7-inch","Tensor G3"]', 4.7, 188, 5, 1, 1],
    ['Xiaomi Redmi Note 13 Pro 5G', 'Xiaomi', 'phones', 'Brand New', 850000, 950000, 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400', '200MP camera phone.', '["6.67-inch","200MP"]', 4.5, 312, 20, 1, 0],
    ['Tecno Camon 20 Pro', 'Tecno', 'phones', 'Brand New', 720000, 850000, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400', 'Affordable Tecno flagship.', '["6.67-inch","64MP"]', 4.3, 150, 18, 1, 0],
    ['Infinix Note 30 Pro', 'Infinix', 'phones', 'Brand New', 680000, 780000, 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=400', 'Big battery Infinix.', '["6.78-inch","5000mAh"]', 4.2, 140, 22, 1, 0],
    ['Nokia G42 5G', 'Nokia', 'phones', 'Brand New', 550000, 650000, 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400', 'Durable Nokia 5G.', '["6.56-inch","50MP"]', 4.1, 95, 14, 1, 0],
    // Laptops
    ['MacBook Air M2 256GB', 'Apple', 'laptops', 'UK Used', 4200000, 4800000, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400', 'UK Used MacBook Air M2.', '["13.6-inch","M2","8GB"]', 4.9, 180, 4, 1, 1],
    ['Dell XPS 15 512GB', 'Dell', 'laptops', 'UK Used', 3800000, 4500000, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400', 'Powerful Dell XPS 15.', '["15.6-inch","i7","16GB"]', 4.7, 120, 3, 1, 1],
    ['HP Pavilion 15', 'HP', 'laptops', 'Brand New', 2100000, 2500000, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400', 'Everyday HP laptop.', '["15.6-inch","i5","8GB"]', 4.4, 90, 8, 1, 0],
    ['Lenovo IdeaPad 3', 'Lenovo', 'laptops', 'Brand New', 1650000, 1900000, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400', 'Budget Lenovo laptop.', '["15.6-inch","Ryzen 5"]', 4.3, 110, 10, 1, 0],
    // TVs
    ['Samsung 55" 4K Smart TV', 'Samsung', 'televisions', 'Brand New', 1800000, 2200000, 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400', 'Crystal UHD Samsung TV.', '["55-inch","4K","Smart"]', 4.6, 200, 6, 1, 1],
    ['LG 50" 4K UHD TV', 'LG', 'televisions', 'Brand New', 1500000, 1800000, 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400', 'LG webOS Smart TV.', '["50-inch","4K"]', 4.5, 160, 5, 1, 0],
    ['Hisense 43" Smart TV', 'Hisense', 'televisions', 'Brand New', 850000, 980000, 'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400', 'Affordable Hisense TV.', '["43-inch","Full HD"]', 4.2, 140, 12, 1, 0],
    // Accessories
    ['iPhone 14 Silicone Case', 'Apple', 'accessories', 'Brand New', 85000, 120000, 'https://images.unsplash.com/photo-1601784551446-20c9e09cdb0f?w=400', 'Official style silicone case.', '["Soft-touch","Drop protection"]', 4.6, 80, 30, 1, 0],
    ['Tempered Glass Screen Protector', 'Generic', 'accessories', 'Brand New', 25000, 40000, 'https://images.unsplash.com/photo-1601784551446-20c9e09cdb0f?w=400', '9H tempered glass.', '["Clear","Anti-scratch"]', 4.4, 200, 50, 1, 0],
    ['Fast Charger 25W Type-C', 'Samsung', 'accessories', 'Brand New', 65000, 90000, 'https://images.unsplash.com/photo-1583863788434-e58a36338a63?w=400', 'Samsung 25W fast charger.', '["25W","USB-C"]', 4.7, 150, 40, 1, 0],
    ['Wireless Earbuds Pro', 'Oraimo', 'accessories', 'Brand New', 95000, 130000, 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=400', 'Oraimo wireless earbuds.', '["Bluetooth 5.3","ANC"]', 4.5, 220, 25, 1, 1],
    ['Power Bank 20000mAh', 'Anker', 'accessories', 'Brand New', 120000, 160000, 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=400', 'Anker high capacity power bank.', '["20000mAh","Fast charge"]', 4.8, 180, 20, 1, 1],
    // Gaming
    ['PlayStation 5 Console', 'Sony', 'gaming', 'Brand New', 2800000, 3200000, 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400', 'PS5 Disc edition.', '["4K","825GB SSD"]', 4.9, 95, 3, 1, 1],
    ['Xbox Series S', 'Microsoft', 'gaming', 'Brand New', 1600000, 1900000, 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400', 'Xbox Series S digital.', '["1440p","512GB"]', 4.7, 70, 4, 1, 0],
    ['PS5 DualSense Controller', 'Sony', 'gaming', 'Brand New', 280000, 350000, 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400', 'Official DualSense controller.', '["Haptic feedback"]', 4.8, 130, 15, 1, 0],
    // Home
    ['Hisense Fridge 200L', 'Hisense', 'home', 'Brand New', 950000, 1100000, 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400', 'Compact fridge for home.', '["200L","Energy efficient"]', 4.4, 60, 5, 1, 0],
    ['Standing Fan 16 inch', 'Generic', 'home', 'Brand New', 120000, 160000, 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400', 'Powerful standing fan.', '["3 speeds","Oscillating"]', 4.3, 90, 20, 1, 0],
    ['Kitchen Blender 1.5L', 'Generic', 'home', 'Brand New', 95000, 130000, 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=400', 'Multi-speed blender.', '["1.5L","Stainless"]', 4.2, 75, 18, 1, 0],
    // Systems
    ['Desktop PC Core i5 8GB 512SSD', 'Dell', 'systems', 'Brand New', 1850000, 2200000, 'https://images.unsplash.com/photo-1587831990711-23ca6441447b?w=400', 'Ready desktop system for office and school.', '["Core i5","8GB RAM","512GB SSD"]', 4.4, 55, 7, 1, 0],
    ['All-in-One PC 23 inch', 'HP', 'systems', 'UK Used', 1450000, 1750000, 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=400', 'UK Used HP All-in-One desktop.', '["23-inch","i5","8GB"]', 4.3, 40, 4, 1, 0],
    // Tablets
    ['iPad 10th Gen 64GB', 'Apple', 'tablets', 'UK Used', 1450000, 1700000, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400', 'UK Used iPad 10th gen.', '["10.9-inch","A14"]', 4.7, 110, 6, 1, 1],
    ['Samsung Galaxy Tab A9', 'Samsung', 'tablets', 'Brand New', 680000, 800000, 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400', 'Affordable Samsung tablet.', '["8.7-inch","64GB"]', 4.3, 85, 10, 1, 0]
  ];

  const stmt = db.prepare(`
    INSERT INTO products (name, brand, category, condition, price, original_price, image, description, specs, rating, views, stock, free_delivery, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of products) stmt.run(p);
  stmt.free();
  console.log(products.length + ' sample products added.');
}

function saveDatabase() {
  if (!db) return;
  fs.writeFileSync(dbPath, Buffer.from(db.export()));
}

function prepare(sql) {
  return {
    all: (...params) => {
      const stmt = db.prepare(sql);
      if (params.length) stmt.bind(params);
      const results = [];
      while (stmt.step()) results.push(stmt.getAsObject());
      stmt.free();
      return results;
    },
    get: (...params) => {
      const stmt = db.prepare(sql);
      if (params.length) stmt.bind(params);
      let result = null;
      if (stmt.step()) result = stmt.getAsObject();
      stmt.free();
      return result;
    },
    run: (...params) => {
      db.run(sql, params);
      saveDatabase();
      const r = db.exec('SELECT last_insert_rowid()');
      return { lastInsertRowid: r[0] ? r[0].values[0][0] : 0 };
    }
  };
}

function getSettings() {
  const rows = prepare('SELECT key, value FROM settings').all();
  const s = { site_name: 'Mobile Shop Ug', site_tagline: "Uganda's Trusted Mobile Store", logo_url: '', phone: '0760632572' };
  rows.forEach(r => { s[r.key] = r.value; });
  return s;
}

module.exports = { initDatabase, prepare, saveDatabase, getDb: () => db, getSettings };
