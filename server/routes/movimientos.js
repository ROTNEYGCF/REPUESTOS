const express = require('express');
const router = express.Router();
const db = require('../database');

// POST /api/movimientos — registrar entrada/salida/ajuste
router.post('/', async (req, res) => {
  const { sku, tipo, cantidad, motivo, usuario } = req.body;
  if (!sku || !tipo || cantidad === undefined) {
    return res.status(400).json({ error: 'SKU, tipo y cantidad son requeridos' });
  }
  if (!['entrada', 'salida', 'ajuste'].includes(tipo)) {
    return res.status(400).json({ error: 'Tipo debe ser: entrada, salida o ajuste' });
  }

  try {
    const producto = await db.get(`SELECT * FROM productos WHERE sku = ? AND activo = 1`, [sku]);
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

    const cant = parseInt(cantidad);
    let nuevoStock;

    if (tipo === 'entrada') {
      nuevoStock = producto.stock + cant;
    } else if (tipo === 'salida') {
      if (producto.stock < cant) {
        return res.status(400).json({ error: `Stock insuficiente. Stock actual: ${producto.stock}` });
      }
      nuevoStock = producto.stock - cant;
    } else { // ajuste
      nuevoStock = cant; // ajuste = nuevo valor absoluto
    }

    // Since we are using sqlite3 and simple promisify, we'll manually execute the two operations.
    // In a real production environment with high concurrency, you'd want a real transaction.
    // Here we'll just run them back-to-back.
    await db.run(`UPDATE productos SET stock = ? WHERE sku = ?`, [nuevoStock, sku]);
    const result = await db.run(`
      INSERT INTO movimientos (sku, tipo, cantidad, motivo, usuario)
      VALUES (?, ?, ?, ?, ?)
    `, [sku, tipo, cant, motivo || '', usuario || 'admin']);

    res.status(201).json({
      message: 'Movimiento registrado',
      id: result.lastID,
      stock_anterior: producto.stock,
      stock_nuevo: nuevoStock
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/movimientos — historial general con filtros
router.get('/', async (req, res) => {
  const { sku, tipo, desde, hasta, page = 1, limit = 50 } = req.query;
  try {
    let baseSql = `FROM movimientos m JOIN productos p ON m.sku = p.sku WHERE 1=1`;
    const params = [];
    if (sku) { baseSql += ` AND m.sku = ?`; params.push(sku); }
    if (tipo) { baseSql += ` AND m.tipo = ?`; params.push(tipo); }
    if (desde) { baseSql += ` AND m.fecha >= ?`; params.push(desde); }
    if (hasta) { baseSql += ` AND m.fecha <= ?`; params.push(hasta + ' 23:59:59'); }

    const countRow = await db.get(`SELECT COUNT(*) as c ${baseSql}`, params);
    const total = countRow.c;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    let sql = `SELECT m.*, p.nombre as nombre_producto ${baseSql} ORDER BY m.fecha DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const rows = await db.all(sql, params);
    res.json({ data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/movimientos/:sku — historial por producto
router.get('/:sku', async (req, res) => {
  try {
    const rows = await db.all(`
      SELECT * FROM movimientos WHERE sku = ? ORDER BY fecha DESC LIMIT 100
    `, [req.params.sku]);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
