const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/aplicaciones?sku=X  o  ?marca_moto=Honda&modelo=CG150
router.get('/', async (req, res) => {
  try {
    const { sku, marca_moto, modelo } = req.query;
    let sql = `SELECT a.*, p.nombre as nombre_producto FROM aplicaciones a JOIN productos p ON a.sku = p.sku WHERE p.activo = 1`;
    const params = [];
    if (sku) { sql += ` AND a.sku = ?`; params.push(sku); }
    if (marca_moto) { sql += ` AND a.marca_moto LIKE ?`; params.push(`%${marca_moto}%`); }
    if (modelo) { sql += ` AND a.modelo LIKE ?`; params.push(`%${modelo}%`); }
    sql += ` ORDER BY a.marca_moto, a.modelo`;
    const rows = await db.all(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
// GET /api/aplicaciones/options — lista consolidada para filtros
router.get('/options', async (req, res) => {
  try {
    const marcas = await db.all(`SELECT DISTINCT marca_moto FROM aplicaciones ORDER BY marca_moto`);
    const modelos = await db.all(`SELECT DISTINCT marca_moto as marca, modelo FROM aplicaciones ORDER BY modelo`);
    const anios = await db.all(`SELECT DISTINCT anio FROM aplicaciones WHERE anio != '' ORDER BY anio DESC`);
    
    res.json({
      marcas: marcas.map(r => r.marca_moto),
      modelos: modelos,
      anios: anios.map(r => r.anio)
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/aplicaciones/marcas — lista única de marcas de moto
router.get('/marcas', async (req, res) => {
  try {
    const rows = await db.all(`SELECT DISTINCT marca_moto FROM aplicaciones ORDER BY marca_moto`);
    res.json(rows.map(r => r.marca_moto));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/aplicaciones/modelos?marca_moto=Honda
router.get('/modelos', async (req, res) => {
  try {
    const { marca_moto } = req.query;
    let sql = `SELECT DISTINCT marca_moto, modelo, cilindrada FROM aplicaciones WHERE 1=1`;
    const params = [];
    if (marca_moto) { sql += ` AND marca_moto = ?`; params.push(marca_moto); }
    sql += ` ORDER BY modelo`;
    const rows = await db.all(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/aplicaciones
router.post('/', async (req, res) => {
  const { sku, marca_moto, modelo, cilindrada, anio } = req.body;
  if (!sku || !marca_moto || !modelo) {
    return res.status(400).json({ error: 'SKU, marca_moto y modelo son requeridos' });
  }
  try {
    // Check if it already exists to avoid conflict error (or use INSERT OR IGNORE)
    const result = await db.run(`
      INSERT OR IGNORE INTO aplicaciones (sku, marca_moto, modelo, cilindrada, anio)
      VALUES (?, ?, ?, ?, ?)
    `, [sku, marca_moto, modelo, cilindrada || '', anio || '']);
    
    if (result.changes === 0) {
      return res.status(409).json({ error: 'Esta compatibilidad ya existe' });
    }
    res.status(201).json({ message: 'Compatibilidad agregada', id: result.lastID });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/aplicaciones/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await db.run(`DELETE FROM aplicaciones WHERE id = ?`, [req.params.id]);
    if (result.changes === 0) return res.status(404).json({ error: 'Aplicación no encontrada' });
    res.json({ message: 'Compatibilidad eliminada' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
