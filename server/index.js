const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 4001;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir frontend estático
app.use(express.static(path.join(__dirname, '..', 'public')));

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/productos',     require('./routes/productos'));
app.use('/api/aplicaciones',  require('./routes/aplicaciones'));
app.use('/api/categorias',    require('./routes/categorias'));
app.use('/api/movimientos',   require('./routes/movimientos'));
app.use('/api/dashboard',     require('./routes/dashboard'));
app.use('/api/import',        require('./routes/importar'));

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'MotoRepuestos API',
    version: '1.0.0',
    endpoints: [
      'GET  /api/dashboard',
      'GET  /api/productos',
      'POST /api/productos',
      'PUT  /api/productos/:sku',
      'DEL  /api/productos/:sku',
      'GET  /api/aplicaciones',
      'POST /api/aplicaciones',
      'DEL  /api/aplicaciones/:id',
      'GET  /api/categorias',
      'POST /api/categorias',
      'GET  /api/movimientos',
      'POST /api/movimientos',
      'POST /api/import/excel',
    ]
  });
});

// Público — Catálogo externo
app.get(['/catalog', '/catalogo'], (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'catalog.html'));
});

// Fallback — servir SPA para cualquier ruta no-API
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`\n🏍️  MotoRepuestos Inventario`);
  console.log(`📦  Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊  API disponible en http://localhost:${PORT}/api\n`);
});

module.exports = app;
