/**
 * seed.js — Seeds default data if collections are empty.
 * Called once at server startup.
 */

const bcrypt = require('bcryptjs');
const { readCollection, writeCollection } = require('./db');

const SALT_ROUNDS = 10;

async function seed() {
  // ── Users
  const users = readCollection('users');
  if (users.length === 0) {
    console.log('[seed] Creating default users…');
    const seeded = [
      {
        id:           'u1',
        username:     'admin',
        passwordHash: await bcrypt.hash('admin123', SALT_ROUNDS),
        role:         'admin',
        createdAt:    new Date().toISOString(),
      },
      {
        id:           'u2',
        username:     'employee',
        passwordHash: await bcrypt.hash('emp123', SALT_ROUNDS),
        role:         'employee',
        createdAt:    new Date().toISOString(),
      },
    ];
    writeCollection('users', seeded);
    console.log('[seed] Users seeded  (admin / admin123)  (employee / emp123)');
  }

  // ── Inventory
  const inventory = readCollection('inventory');
  if (inventory.length === 0) {
    console.log('[seed] Creating demo inventory…');
    const items = [
      { id: 1, name: 'Steel Rod 10mm',     category: 'Steel',    qty: 150, price: 4.50  },
      { id: 2, name: 'Aluminum Sheet 2mm', category: 'Aluminum', qty:   8, price: 12.00 },
      { id: 3, name: 'Copper Wire 1.5mm',  category: 'Copper',   qty:  60, price: 8.75  },
      { id: 4, name: 'Iron Pipe 25mm',      category: 'Iron',     qty:   5, price: 6.20  },
      { id: 5, name: 'Steel Plate 5mm',     category: 'Steel',    qty: 200, price: 18.00 },
      { id: 6, name: 'Aluminum Bar 20mm',   category: 'Aluminum', qty:   9, price: 9.40  },
    ].map(p => ({ ...p, createdAt: new Date().toISOString() }));
    writeCollection('inventory', items);
    console.log('[seed] Inventory seeded.');
  }

  // ── Orders (start empty)
  const orders = readCollection('orders');
  if (orders.length === 0) {
    writeCollection('orders', []);
  }
}

module.exports = seed;
