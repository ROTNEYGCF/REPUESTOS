/* ═══════════════════════════════════════════════════════
   alertas.js — Vista de alertas de stock
   ═══════════════════════════════════════════════════════ */
window.AlertasPage = {
  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>🔔 Alertas de Stock</h1><div class="sub">Productos que requieren atención inmediata</div></div>
        <div class="page-header-actions">
          <button class="btn btn-secondary btn-sm" onclick="AlertasPage.render()">🔄 Actualizar</button>
        </div>
      </div>
      <div id="alertasContent"><div class="page-loading"><div class="spinner"></div></div></div>
    `;
    await this.load();
  },

  async load() {
    const el = document.getElementById('alertasContent');
    if (!el) return;
    try {
      const params = new URLSearchParams({ stock_critico: 'sin_stock', limit: 200 });
      const sinStock = await API.get(`/productos?${params}`);
      params.set('stock_critico', 'bajo');
      const stockBajo = await API.get(`/productos?${params}`);

      if (!sinStock.data.length && !stockBajo.data.length) {
        el.innerHTML = `
          <div class="empty-state" style="padding:80px 20px">
            <div class="empty-state-icon" style="font-size:64px">✅</div>
            <h3 style="color:var(--success)">¡Inventario en orden!</h3>
            <p>No hay productos con problemas de stock en este momento</p>
          </div>
        `;
        document.getElementById('badge-alertas').style.display = 'none';
        return;
      }

      el.innerHTML = `
        <!-- Sin stock -->
        ${sinStock.data.length ? `
        <div class="card" style="margin-bottom:20px">
          <div class="card-header">
            <span class="card-title">🚨 Sin stock — ${sinStock.data.length} productos</span>
            <span class="badge badge-danger">Reposición urgente</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>SKU</th><th>Producto</th><th>Categoría</th><th>Marca</th><th>Precio</th><th>Stock mín.</th><th>Acciones</th></tr></thead>
              <tbody>
                ${sinStock.data.map(p => `<tr style="background:var(--danger-dim)">
                  <td class="sku-cell">${escHtml(p.sku)}</td>
                  <td><strong>${escHtml(p.nombre)}</strong></td>
                  <td>${escHtml(p.categoria||'—')}</td>
                  <td>${escHtml(p.marca_repuesto||'—')}</td>
                  <td style="color:var(--accent);font-weight:600">${formatCurrency(p.precio)}</td>
                  <td>${p.stock_minimo || '—'}</td>
                  <td>
                    <div class="actions-group">
                      <button class="btn btn-success btn-sm" onclick="AlertasPage.openEntrada('${escHtml(p.sku)}','${escHtml(p.nombre)}')">+ Entrada</button>
                      <button class="btn btn-ghost btn-icon" onclick="ProductosPage.openEdit('${escHtml(p.sku)}');navigate('productos')">✏️</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}

        <!-- Stock bajo -->
        ${stockBajo.data.length ? `
        <div class="card">
          <div class="card-header">
            <span class="card-title">⚠️ Stock bajo — ${stockBajo.data.length} productos</span>
            <span class="badge badge-warning">Pronto se acabarán</span>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>SKU</th><th>Producto</th><th>Categoría</th><th>Stock actual</th><th>Stock mín.</th><th>Precio</th><th>Acciones</th></tr></thead>
              <tbody>
                ${stockBajo.data.map(p => `<tr style="background:var(--warning-dim)">
                  <td class="sku-cell">${escHtml(p.sku)}</td>
                  <td><strong>${escHtml(p.nombre)}</strong></td>
                  <td>${escHtml(p.categoria||'—')}</td>
                  <td>
                    <span class="stock-indicator">
                      <span class="stock-dot low"></span>
                      <strong>${p.stock}</strong>
                    </span>
                  </td>
                  <td>${p.stock_minimo}</td>
                  <td style="color:var(--accent);font-weight:600">${formatCurrency(p.precio)}</td>
                  <td>
                    <div class="actions-group">
                      <button class="btn btn-success btn-sm" onclick="AlertasPage.openEntrada('${escHtml(p.sku)}','${escHtml(p.nombre)}')">+ Entrada</button>
                      <button class="btn btn-ghost btn-icon" onclick="ProductosPage.openEdit('${escHtml(p.sku)}');navigate('productos')">✏️</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
      `;
    } catch(e) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Error</h3><p>${e.message}</p></div>`;
    }
  },

  openEntrada(sku, nombre) {
    Modal.open(`📦 Registrar Entrada — ${escHtml(nombre)}`, `
      <div class="form-group">
        <label class="form-label">Cantidad a ingresar</label>
        <input class="form-control" type="number" id="alCant" min="1" placeholder="Ej: 10">
      </div>
      <div class="form-group">
        <label class="form-label">Motivo / Factura</label>
        <input class="form-control" id="alMotivo" placeholder="Factura #, proveedor...">
      </div>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-success" onclick="AlertasPage.saveEntrada('${escHtml(sku)}')">✔ Registrar Entrada</button>
    `);
  },

  async saveEntrada(sku) {
    const cant = parseInt(document.getElementById('alCant').value);
    if (!cant || cant <= 0) { Toast.error('Ingresa una cantidad válida'); return; }
    try {
      const res = await API.post('/movimientos', { sku, tipo: 'entrada', cantidad: cant, motivo: document.getElementById('alMotivo').value.trim() });
      Modal.close();
      Toast.success(`Entrada registrada. Nuevo stock: ${res.stock_nuevo}`);
      await this.load();
      refreshAlertBadge();
    } catch(e) { Toast.error(e.message); }
  }
};
