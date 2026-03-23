const express = require('express');
const router = express.Router();
const db = require('../database');

// GET /api/dashboard
router.get('/', async (req, res) => {
  try {
    const totalProductos = (await db.get(`SELECT COUNT(*) as c FROM productos WHERE activo=1`)).c;
    const sinStock = (await db.get(`SELECT COUNT(*) as c FROM productos WHERE activo=1 AND stock=0`)).c;
    const stockBajo = (await db.get(`SELECT COUNT(*) as c FROM productos WHERE activo=1 AND stock>0 AND stock_minimo>0 AND stock<=stock_minimo`)).c;
    const valorInventario = (await db.get(`SELECT COALESCE(SUM(stock*precio),0) as v FROM productos WHERE activo=1`)).v;
    const totalCategorias = (await db.get(`SELECT COUNT(DISTINCT categoria) as c FROM productos WHERE activo=1`)).c;
    const totalAplicaciones = (await db.get(`SELECT COUNT(*) as c FROM aplicaciones`)).c;

    const porCategoria = await db.all(`
      SELECT categoria, COUNT(*) as cantidad, SUM(stock) as stock_total
      FROM productos WHERE activo=1 AND categoria != ''
      GROUP BY categoria ORDER BY cantidad DESC LIMIT 8
    `);

    const ultimosMovimientos = await db.all(`
      SELECT m.*, p.nombre as nombre_producto
      FROM movimientos m JOIN productos p ON m.sku=p.sku
      ORDER BY m.fecha DESC LIMIT 10
    `);

    const alertas = await db.all(`
      SELECT p.sku, p.nombre, p.stock, p.stock_minimo,
        CASE WHEN p.stock=0 THEN 'sin_stock' ELSE 'stock_bajo' END as tipo_alerta
      FROM productos p
      WHERE p.activo=1 AND (p.stock=0 OR (p.stock_minimo>0 AND p.stock<=p.stock_minimo))
      ORDER BY p.stock ASC LIMIT 10
    `);

    res.json({
      totalProductos,
      sinStock,
      stockBajo,
      valorInventario,
      totalCategorias,
      totalAplicaciones,
      porCategoria,
      ultimosMovimientos,
      alertas
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
