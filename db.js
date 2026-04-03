/**
 * db.js — Simple JSON file-based persistent storage
 * Each "table" is stored as a separate .json file under /data
 */

const fs   = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

/**
 * Read a collection from disk. Returns [] if file doesn't exist.
 * @param {string} name  e.g. 'users', 'inventory', 'orders'
 */
function readCollection(name) {
  const file = path.join(DATA_DIR, `${name}.json`);
  if (!fs.existsSync(file)) return [];
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

/**
 * Write a collection to disk (atomic: write to tmp, then rename).
 */
function writeCollection(name, data) {
  const file    = path.join(DATA_DIR, `${name}.json`);
  const tmpFile = file + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, file);
}

module.exports = { readCollection, writeCollection };
