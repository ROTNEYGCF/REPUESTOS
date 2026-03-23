const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '..', 'inventario.db');
const db = new sqlite3.Database(DB_PATH);

// Promisify database methods
const dbAsync = {
  run: (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  }),
  get: (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  }),
  all: (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  }),
  exec: (sql) => new Promise((resolve, reject) => {
    db.exec(sql, err => {
      if (err) reject(err);
      else resolve();
    });
  }),
  // Simple transaction wrapper
  transaction: async (work) => {
    return new Promise((resolve, reject) => {
      db.serialize(async () => {
        try {
          db.run('BEGIN TRANSACTION');
          const result = await work();
          db.run('COMMIT');
          resolve(result);
        } catch (e) {
          db.run('ROLLBACK');
          reject(e);
        }
      });
    });
  }
};

// ─── Crear tablas si no existen ───────────────────────────────────────────────
const init = async () => {
  await dbAsync.exec(`
    CREATE TABLE IF NOT EXISTS categorias (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      categoria   TEXT NOT NULL,
      subcategoria TEXT NOT NULL,
      codigo      TEXT UNIQUE,
      UNIQUE(categoria, subcategoria)
    );

    CREATE TABLE IF NOT EXISTS productos (
      sku           TEXT PRIMARY KEY,
      nombre        TEXT NOT NULL,
      categoria     TEXT,
      subcategoria  TEXT,
      marca_repuesto TEXT,
      precio        REAL DEFAULT 0,
      stock         INTEGER DEFAULT 0,
      stock_minimo  INTEGER DEFAULT 0,
      descripcion   TEXT,
      activo        INTEGER DEFAULT 1,
      fecha_creacion TEXT DEFAULT (datetime('now','localtime')),
      fecha_actualizacion TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS aplicaciones (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      sku        TEXT NOT NULL REFERENCES productos(sku) ON DELETE CASCADE,
      marca_moto TEXT NOT NULL,
      modelo     TEXT NOT NULL,
      cilindrada TEXT,
      anio       TEXT,
      UNIQUE(sku, marca_moto, modelo, cilindrada, anio)
    );

    CREATE TABLE IF NOT EXISTS movimientos (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      sku       TEXT NOT NULL REFERENCES productos(sku),
      tipo      TEXT NOT NULL CHECK(tipo IN ('entrada','salida','ajuste')),
      cantidad  INTEGER NOT NULL,
      motivo    TEXT,
      usuario   TEXT DEFAULT 'admin',
      fecha     TEXT DEFAULT (datetime('now','localtime'))
    );
  `);

  // SQLite doesn't directly support standard row update timestamps, we can use triggers or update manually.
  // We'll keep it simple for now as we don't strictly need them for the core logic.
};

init()
  .then(() => console.log('✅ Base de datos inicializada (sqlite3)'))
  .catch(err => console.error('❌ Error initializing DB:', err));

module.exports = dbAsync;
