

const express  = require('express');
const cors     = require('cors');
const bcrypt   = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path     = require('path');
const seed     = require('./seed');
const { readCollection, writeCollection } = require('./db');

// ─── App setup ───────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

// Serve the frontend from /public
app.use(express.static(path.join(__dirname, 'public')));

// ─── Simple in-memory session store (token → user) ───────────────────────────
// For production swap this for JWT or a proper session store.
const sessions = new Map();   // token → { id, username, role }

// ─── Auth middleware ──────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: 'Unauthorised. Please log in.' });
  }
  req.user = sessions.get(token);
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    next();
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const nextId = (items) =>
  items.length > 0 ? Math.max(...items.map(p => p.id)) + 1 : 1;

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const users = readCollection('users');
  const user  = users.find(u => u.username === username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const token = uuidv4();
  const sessionUser = { id: user.id, username: user.username, role: user.role };
  sessions.set(token, sessionUser);

  res.json({ token, user: sessionUser });
});

// POST /api/auth/logout
app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = req.headers['x-auth-token'];
  sessions.delete(token);
  res.json({ message: 'Logged out.' });
});

// GET /api/auth/me  — validate a stored token on page reload
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
// GET /api/inventory
app.get('/api/inventory', requireAuth, (req, res) => {
  const inv = readCollection('inventory');
  res.json(inv);
});

// GET /api/inventory/export/csv  — must be before /:id to avoid conflict
app.get('/api/inventory/export/csv', requireAuth, (req, res) => {
  const inv  = readCollection('inventory');
  const rows = [['ID', 'Name', 'Category', 'Quantity', 'Unit Price', 'Status']];
  inv.forEach(p => rows.push([
    p.id,
    `"${p.name}"`,
    p.category,
    p.qty,
    Number(p.price).toFixed(2),
    p.qty <= 10 ? 'Low Stock' : 'In Stock',
  ]));
  const csv = rows.map(r => r.join(',')).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition',
    `attachment; filename="steelworks_inventory_${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

// GET /api/inventory/:id
app.get('/api/inventory/:id', requireAuth, (req, res) => {
  const inv = readCollection('inventory');
  const p   = inv.find(x => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Product not found.' });
  res.json(p);
});

// POST /api/inventory  [admin]
app.post('/api/inventory', requireAdmin, (req, res) => {
  const { name, category, qty, price } = req.body;
  if (!name || !category || qty === undefined || price === undefined) {
    return res.status(400).json({ error: 'name, category, qty and price are required.' });
  }
  if (isNaN(Number(qty)) || Number(qty) < 0) {
    return res.status(400).json({ error: 'qty must be a non-negative number.' });
  }
  if (isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ error: 'price must be a non-negative number.' });
  }

  const inv     = readCollection('inventory');
  const product = {
    id:        nextId(inv),
    name:      name.trim(),
    category,
    qty:       Number(qty),
    price:     Number(price),
    createdAt: new Date().toISOString(),
  };
  inv.push(product);
  writeCollection('inventory', inv);
  res.status(201).json(product);
});

// PUT /api/inventory/:id  [admin]
app.put('/api/inventory/:id', requireAdmin, (req, res) => {
  const inv = readCollection('inventory');
  const idx = inv.findIndex(x => x.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });

  const { name, category, qty, price } = req.body;
  if (!name || !category || qty === undefined || price === undefined) {
    return res.status(400).json({ error: 'name, category, qty and price are required.' });
  }
  if (isNaN(Number(qty)) || Number(qty) < 0) {
    return res.status(400).json({ error: 'qty must be a non-negative number.' });
  }
  if (isNaN(Number(price)) || Number(price) < 0) {
    return res.status(400).json({ error: 'price must be a non-negative number.' });
  }

  inv[idx] = {
    ...inv[idx],
    name:      name.trim(),
    category,
    qty:       Number(qty),
    price:     Number(price),
    updatedAt: new Date().toISOString(),
  };
  writeCollection('inventory', inv);
  res.json(inv[idx]);
});

// DELETE /api/inventory/:id  [admin]
app.delete('/api/inventory/:id', requireAdmin, (req, res) => {
  let inv = readCollection('inventory');
  const exists = inv.find(x => x.id === Number(req.params.id));
  if (!exists) return res.status(404).json({ error: 'Product not found.' });

  inv = inv.filter(x => x.id !== Number(req.params.id));
  writeCollection('inventory', inv);
  res.json({ message: 'Product deleted.' });
});


// GET /api/orders
app.get('/api/orders', requireAuth, (req, res) => {
  const orders = readCollection('orders');
  res.json(orders);
});

// POST /api/orders  — place an order (deducts stock)
app.post('/api/orders', requireAuth, (req, res) => {
  const { productId, qty } = req.body;
  if (!productId || !qty) {
    return res.status(400).json({ error: 'productId and qty are required.' });
  }
  const amount = Number(qty);
  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'qty must be a positive number.' });
  }

  const inv = readCollection('inventory');
  const idx = inv.findIndex(x => x.id === Number(productId));
  if (idx === -1) return res.status(404).json({ error: 'Product not found.' });
  if (inv[idx].qty < amount) {
    return res.status(400).json({
      error: `Insufficient stock. Only ${inv[idx].qty} units available.`,
    });
  }

  // Deduct stock
  inv[idx].qty -= amount;
  inv[idx].updatedAt = new Date().toISOString();
  writeCollection('inventory', inv);

  // Log order
  const orders = readCollection('orders');
  const order  = {
    id:          uuidv4(),
    productId:   Number(productId),
    productName: inv[idx].name,
    qty:         amount,
    user:        req.user.username,
    timestamp:   new Date().toISOString(),
  };
  orders.push(order);
  writeCollection('orders', orders);

  res.status(201).json({
    order,
    product:   inv[idx],
    lowStock:  inv[idx].qty <= 10,
  });
});

// GET /api/stats
app.get('/api/stats', requireAuth, (req, res) => {
  const inv    = readCollection('inventory');
  const orders = readCollection('orders');

  const lowItems   = inv.filter(p => p.qty <= 10);
  const categories = [...new Set(inv.map(p => p.category))];
  const totalQty   = inv.reduce((s, p) => s + p.qty, 0);
  const recentOrders = [...orders].reverse().slice(0, 8);

  res.json({
    totalProducts:  inv.length,
    totalQty,
    lowStockCount:  lowItems.length,
    categoryCount:  categories.length,
    orderCount:     orders.length,
    lastOrderTime:  orders.length > 0 ? orders[orders.length - 1].timestamp : null,
    lowStockItems:  lowItems,
    recentOrders,
  });
});

// ─── SPA fallback: serve index.html for any unmatched GET ────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
seed().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🔩 Steelworks IMS running at http://localhost:${PORT}`);
    console.log(`   Default credentials: admin / admin123  |  employee / emp123\n`);
  });
});
