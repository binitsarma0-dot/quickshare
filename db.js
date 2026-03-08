const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DB_DIR, 'quickshare.db');

let db;

async function initDb() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      originalName TEXT NOT NULL,
      storedName TEXT NOT NULL,
      size INTEGER NOT NULL,
      mimeType TEXT,
      createdAt TEXT NOT NULL
    )
  `);

  saveDb();
  return db;
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function insertFile({ id, originalName, storedName, size, mimeType }) {
  db.run(
    `INSERT INTO files (id, originalName, storedName, size, mimeType, createdAt) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, originalName, storedName, size, mimeType, new Date().toISOString()]
  );
  saveDb();
}

function getFileById(id) {
  const stmt = db.prepare('SELECT * FROM files WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function getAllFiles() {
  const results = [];
  const stmt = db.prepare('SELECT * FROM files ORDER BY createdAt DESC');
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

module.exports = { initDb, insertFile, getFileById, getAllFiles };
