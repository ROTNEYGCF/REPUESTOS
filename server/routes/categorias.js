const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/categorias
router.get('/', async (req, res) => {
  try {
    const rows = await db.all(`SELECT * FROM categorias ORDER BY categoria, subcategoria`);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/categorias/grouped — agrupadas por categoría
router.get('/grouped', async (req, res) => {
  try {
    const rows = await db.all(`SELECT DISTINCT categoria, subcategoria FROM categorias ORDER BY categoria, subcategoria`);
    const grouped = {};
    rows.forEach(r => {
      if (!grouped[r.categoria]) grouped[r.categoria] = [];
      grouped[r.categoria].push(r.subcategoria);
    });
    res.json(grouped);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/categorias
router.post('/', async (req, res) => {
  const { categoria, subcategoria, codigo } = req.body;
  if (!categoria || !subcategoria) return res.status(400).json({ error: 'Categoria y subcategoria requeridas' });
  try {
    const result = await db.run(`
      INSERT OR IGNORE INTO categorias (categoria, subcategoria, codigo) VALUES (?, ?, ?)
    `, [categoria, subcategoria, codigo || '']);
    res.status(201).json({ message: 'Categoría creada', id: result.lastID });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/categorias/:id
router.delete('/:id', async (req, res) => {
  try {
    await db.run(`DELETE FROM categorias WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Categoría eliminada' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
