const express = require('express');
const router = express.Router();
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const db = require('../database');

const upload = multer({
  dest: path.join(__dirname, '..', 'uploads'),
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls') cb(null, true);
    else cb(new Error('Solo se permiten archivos Excel (.xlsx, .xls)'));
  },
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// POST /api/import/excel
router.post('/excel', upload.single('excel'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se subió ningún archivo' });

  const resultado = {
    categorias: { agregadas: 0, actualizadas: 0, errores: [] },
    productos: { agregados: 0, actualizados: 0, errores: [] },
    aplicaciones: { agregadas: 0, omitidas: 0, errores: [] },
  };

  try {
    const wb = XLSX.readFile(req.file.path);

    // ─── 1. IMPORTAR CATEGORIAS ───────────────────────────────────────────────
    const sheetCat = wb.Sheets['CATEGORIAS'] || wb.Sheets['categorias'];
    if (sheetCat) {
      const rows = XLSX.utils.sheet_to_json(sheetCat, { defval: '' });
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const cat = String(row['Categoria'] || row['categoria'] || '').trim();
        const sub = String(row['Subcategoria'] || row['subcategoria'] || '').trim();
        const cod = String(row['Codigo'] || row['codigo'] || '').trim();
        if (!cat || !sub) {
          resultado.categorias.errores.push(`Fila ${i + 2}: Categoría o subcategoría vacía`);
          continue;
        }
        try {
          const r = await db.run(`INSERT OR IGNORE INTO categorias (categoria, subcategoria, codigo) VALUES (?, ?, ?)`, [cat, sub, cod]);
          if (r.changes > 0) resultado.categorias.agregadas++;
          else resultado.categorias.actualizadas++;
        } catch (e) {
          resultado.categorias.errores.push(`Fila ${i + 2}: ${e.message}`);
        }
      }
    }

    // ─── 2. IMPORTAR PRODUCTOS ────────────────────────────────────────────────
    const sheetProd = wb.Sheets['PLANTILLA_PRODUCTOS'] || wb.Sheets['PRODUCTOS'] || wb.Sheets['productos'];
    if (sheetProd) {
      const rows = XLSX.utils.sheet_to_json(sheetProd, { defval: '' });
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const sku = String(row['SKU'] || row['sku'] || '').trim().toUpperCase();
        const nombre = String(row['Nombre'] || row['nombre'] || '').trim();
        if (!sku || !nombre) {
          resultado.productos.errores.push(`Fila ${i + 2}: SKU o nombre vacío`);
          continue;
        }
        
        try {
          const existe = await db.get(`SELECT sku FROM productos WHERE sku=?`, [sku]);
          
          await db.run(`
            INSERT INTO productos (sku, nombre, categoria, subcategoria, marca_repuesto, precio, stock, descripcion)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(sku) DO UPDATE SET
              nombre=excluded.nombre,
              categoria=excluded.categoria,
              subcategoria=excluded.subcategoria,
              marca_repuesto=excluded.marca_repuesto,
              precio=excluded.precio,
              stock=excluded.stock,
              descripcion=excluded.descripcion
          `, [
            sku, nombre,
            String(row['Categoria'] || row['categoria'] || '').trim(),
            String(row['Subcategoria'] || row['subcategoria'] || '').trim(),
            String(row['Marca Repuesto'] || row['marca_repuesto'] || '').trim(),
            parseFloat(row['Precio'] || row['precio'] || 0) || 0,
            parseInt(row['Stock'] || row['stock'] || 0) || 0,
            String(row['Descripcion'] || row['descripcion'] || '').trim()
          ]);

          if (existe) resultado.productos.actualizados++;
          else resultado.productos.agregados++;
        } catch (e) {
          resultado.productos.errores.push(`Fila ${i + 2} (${sku}): ${e.message}`);
        }
      }
    }

    // ─── 3. IMPORTAR APLICACIONES ─────────────────────────────────────────────
    const sheetApp = wb.Sheets['PLANTILLA_APLICACIONES'] || wb.Sheets['APLICACIONES'] || wb.Sheets['aplicaciones'];
    if (sheetApp) {
      const rows = XLSX.utils.sheet_to_json(sheetApp, { defval: '' });
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const sku = String(row['SKU'] || row['sku'] || '').trim().toUpperCase();
        const marca = String(row['Marca Moto'] || row['marca_moto'] || '').trim();
        const modelo = String(row['Modelo'] || row['modelo'] || '').trim();
        if (!sku || !marca || !modelo) {
          resultado.aplicaciones.errores.push(`Fila ${i + 2}: SKU, marca o modelo vacío`);
          continue;
        }

        try {
          const prod = await db.get(`SELECT sku FROM productos WHERE sku=? AND activo=1`, [sku]);
          if (!prod) {
            resultado.aplicaciones.errores.push(`Fila ${i + 2}: SKU "${sku}" no existe en productos`);
            continue;
          }

          const r = await db.run(`
            INSERT OR IGNORE INTO aplicaciones (sku, marca_moto, modelo, cilindrada, anio)
            VALUES (?, ?, ?, ?, ?)
          `, [
            sku, marca, modelo,
            String(row['Cilindrada'] || row['cilindrada'] || '').trim(),
            String(row['Año'] || row['Anio'] || row['anio'] || '').trim()
          ]);
          if (r.changes > 0) resultado.aplicaciones.agregadas++;
          else resultado.aplicaciones.omitidas++;
        } catch (e) {
          resultado.aplicaciones.errores.push(`Fila ${i + 2}: ${e.message}`);
        }
      }
    }

    res.json({ message: 'Importación completada', resultado });
  } catch (e) {
    res.status(500).json({ error: 'Error al procesar el archivo: ' + e.message });
  } finally {
    if (req.file && fs.existsSync(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
  }
});

module.exports = router;
