# 🔩 STEELWORKS — Inventory Management System

A full-stack inventory management app for metal products, with an Express backend and persistent JSON file storage.

---

## Quick Start

```bash
npm install
npm start
```

Open **http://localhost:3000** in your browser.

Default credentials:
| Role     | Username | Password  |
|----------|----------|-----------|
| Admin    | admin    | admin123  |
| Employee | employee | emp123    |

---

## Project Structure

```
steelworks/
├── server.js          # Express app + all API routes
├── db.js              # JSON file persistence layer
├── seed.js            # Seeds default users & demo inventory
├── package.json
├── data/              # Persistent JSON files (auto-created)
│   ├── users.json
│   ├── inventory.json
│   └── orders.json
└── public/
    └── index.html     # Single-page frontend
```

---

## API Endpoints

### Auth
| Method | Path              | Description           | Auth     |
|--------|-------------------|-----------------------|----------|
| POST   | /api/auth/login   | Login → returns token | Public   |
| POST   | /api/auth/logout  | Invalidate token      | Required |
| GET    | /api/auth/me      | Validate stored token | Required |

### Inventory
| Method | Path                        | Description         | Auth         |
|--------|-----------------------------|---------------------|--------------|
| GET    | /api/inventory              | List all products   | Required     |
| GET    | /api/inventory/:id          | Get one product     | Required     |
| POST   | /api/inventory              | Add product         | Admin only   |
| PUT    | /api/inventory/:id          | Update product      | Admin only   |
| DELETE | /api/inventory/:id          | Delete product      | Admin only   |
| GET    | /api/inventory/export/csv   | Download CSV        | Required     |

### Orders
| Method | Path         | Description           | Auth     |
|--------|--------------|-----------------------|----------|
| GET    | /api/orders  | List all orders       | Required |
| POST   | /api/orders  | Place order (deducts stock) | Required |

### Stats
| Method | Path        | Description              | Auth     |
|--------|-------------|--------------------------|----------|
| GET    | /api/stats  | Dashboard summary stats  | Required |

---

## Auth Flow

Tokens are generated server-side (UUID v4) and kept in an **in-memory Map** on the server. The client stores the token in `localStorage` and sends it as an `x-auth-token` header.

> For production, replace the in-memory session store with **JWT** or **Redis**.

---

## Data Storage

All data is written as **pretty-printed JSON** to `/data/*.json` using an atomic write pattern (write to `.tmp`, then `rename`). No database required.

---

## Development

```bash
npm run dev   # uses nodemon for auto-restart
```
