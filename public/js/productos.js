/* ═══════════════════════════════════════════════════════
   productos.js — Gestión completa de productos
   ═══════════════════════════════════════════════════════ */
window.ProductosPage = {
  currentPage: 1,
  filters: { q: '', categoria: '', stock_critico: '' },
  categorias: [],

  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>📦 Productos</h1><div class="sub" id="prod-count">Cargando...</div></div>
        <div class="page-header-actions">
          <button class="btn btn-primary" id="btnCrearProd">+ Nuevo Producto</button>
        </div>
      </div>

      <div class="filters-bar">
        <input type="text" id="filterQ" placeholder="🔍 Buscar por nombre, SKU o marca..." value="${escHtml(this.filters.q)}">
        <select id="filterCat"><option value="">Todas las categorías</option></select>
        <select id="filterStock">
          <option value="">Todo el stock</option>
          <option value="ok">En stock</option>
          <option value="bajo">Stock bajo</option>
          <option value="sin_stock">Sin stock</option>
        </select>
        <button class="btn btn-secondary btn-sm" id="btnLimpiarFiltros">✕ Limpiar</button>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table id="prodTable">
            <thead><tr>
              <th>SKU</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Marca</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Estado</th>
              <th>Compatib.</th>
              <th>Acciones</th>
            </tr></thead>
            <tbody id="prodBody">
              <tr><td colspan="9"><div class="page-loading"><div class="spinner"></div></div></td></tr>
            </tbody>
          </table>
        </div>
        <div id="prodPagination" class="pagination"></div>
      </div>
    `;

    document.getElementById('btnCrearProd').onclick = () => this.openCreate();
    document.getElementById('btnLimpiarFiltros').onclick = () => this.clearFilters();

    let searchTimer;
    document.getElementById('filterQ').addEventListener('input', e => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { this.filters.q = e.target.value; this.currentPage = 1; this.loadTable(); }, 350);
    });
    document.getElementById('filterCat').addEventListener('change', e => {
      this.filters.categoria = e.target.value; this.currentPage = 1; this.loadTable();
    });
    document.getElementById('filterStock').addEventListener('change', e => {
      this.filters.stock_critico = e.target.value; this.currentPage = 1; this.loadTable();
    });

    await this.loadCategorias();
    await this.loadTable();
  },

  async loadCategorias() {
    try {
      const cats = await API.get('/categorias/grouped');
      this.categorias = Object.keys(cats);
      const sel = document.getElementById('filterCat');
      if (!sel) return;
      this.categorias.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        if (c === this.filters.categoria) opt.selected = true;
        sel.appendChild(opt);
      });
    } catch(_) {}
  },

  async loadTable() {
    const tbody = document.getElementById('prodBody');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="9"><div class="page-loading"><div class="spinner"></div></div></td></tr>`;

    const params = new URLSearchParams({
      page: this.currentPage,
      limit: 30,
      q: this.filters.q,
      categoria: this.filters.categoria,
      stock_critico: this.filters.stock_critico,
    });

    try {
      const data = await API.get(`/productos?${params}`);
      document.getElementById('prod-count').textContent = `${data.total} productos encontrados`;

      if (!data.data.length) {
        tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-state-icon">📦</div><h3>Sin resultados</h3><p>Prueba con otros filtros</p></div></td></tr>`;
        document.getElementById('prodPagination').innerHTML = '';
        return;
      }

      tbody.innerHTML = data.data.map(p => {
        const cls  = stockClass(p.stock, p.stock_minimo);
        const dot  = `<span class="stock-dot ${cls}"></span>`;
        return `<tr>
          <td data-label="SKU" class="sku-cell">${escHtml(p.sku)}</td>
          <td data-label="Nombre"><strong>${escHtml(p.nombre)}</strong>${p.descripcion ? `<br><small style="color:var(--text-muted)">${escHtml(p.descripcion.substring(0,50))}${p.descripcion.length>50?'…':''}</small>` : ''}</td>
          <td data-label="Categoría">${p.categoria ? `<span class="badge badge-muted">${escHtml(p.categoria)}</span>${p.subcategoria?`<br><small style="color:var(--text-subtle)">${escHtml(p.subcategoria)}</small>`:''}` : '—'}</td>
          <td data-label="Marca">${escHtml(p.marca_repuesto) || '—'}</td>
          <td data-label="Precio" style="font-weight:600;color:var(--accent)">${formatCurrency(p.precio)}</td>
          <td data-label="Stock"><span class="stock-indicator">${dot}${p.stock}</span></td>
          <td data-label="Estado">${stockBadge(p.stock, p.stock_minimo)}</td>
          <td data-label="Compatib." style="text-align:center"><span class="badge badge-info">${p.total_aplicaciones}</span></td>
          <td data-label="Acciones">
            <div class="actions-group">
              <button class="btn btn-ghost btn-icon" title="Editar" onclick="ProductosPage.openEdit('${escHtml(p.sku)}')">✏️</button>
              <button class="btn btn-ghost btn-icon" title="Movimiento de stock" onclick="ProductosPage.openMovimiento('${escHtml(p.sku)}', '${escHtml(p.nombre)}', ${p.stock})">📦</button>
              <button class="btn btn-ghost btn-icon" title="Compatibilidad" onclick="navigate('aplicaciones');AplicacionesPage.setSku('${escHtml(p.sku)}')">🔗</button>
              <button class="btn btn-ghost btn-icon" title="Eliminar" onclick="ProductosPage.eliminar('${escHtml(p.sku)}')">🗑️</button>
            </div>
          </td>
        </tr>`;
      }).join('');

      this.renderPagination(data.total, data.page, data.limit);
    } catch(e) {
      tbody.innerHTML = `<tr><td colspan="9" style="color:var(--danger);padding:20px;text-align:center">Error: ${e.message}</td></tr>`;
    }
  },

  renderPagination(total, page, limit) {
    const pages = Math.ceil(total / limit);
    if (pages <= 1) { document.getElementById('prodPagination').innerHTML = ''; return; }
    let html = `<span class="page-info">${total} resultados — Página ${page}/${pages}</span>`;
    html += `<button class="page-btn" onclick="ProductosPage.goPage(${page-1})" ${page===1?'disabled':''}>‹</button>`;
    for (let i=1; i<=pages; i++) {
      if (pages > 7 && Math.abs(i-page) > 2 && i!==1 && i!==pages) {
        if (i === page-3 || i === page+3) html += `<span style="color:var(--text-muted)">…</span>`;
        continue;
      }
      html += `<button class="page-btn ${i===page?'active':''}" onclick="ProductosPage.goPage(${i})">${i}</button>`;
    }
    html += `<button class="page-btn" onclick="ProductosPage.goPage(${page+1})" ${page===pages?'disabled':''}>›</button>`;
    document.getElementById('prodPagination').innerHTML = html;
  },

  goPage(p) { this.currentPage = p; this.loadTable(); },

  clearFilters() {
    this.filters = { q: '', categoria: '', stock_critico: '' };
    this.currentPage = 1;
    this.render();
  },

  async getCatsForForm() {
    try { return await API.get('/categorias/grouped'); } catch(_) { return {}; }
  },

  async openCreate() {
    const cats = await this.getCatsForForm();
    const catOpts = Object.keys(cats).map(c => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
    Modal.open('➕ Nuevo Producto', `
      <form id="formProd">
        <div class="form-row">
          <div class="form-group"><label class="form-label">SKU *</label><input class="form-control" id="pSku" placeholder="HON-FLT-001" required></div>
          <div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="pNombre" placeholder="Filtro de aceite" required></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Categoría</label>
            <select class="form-control" id="pCat" onchange="ProductosPage.onCatChange(this.value)">
              <option value="">— Seleccionar —</option>${catOpts}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Subcategoría</label>
            <select class="form-control" id="pSubcat"><option value="">— Seleccionar categoría primero —</option></select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Marca del repuesto</label><input class="form-control" id="pMarca" placeholder="Fram, Purolator..."></div>
          <div class="form-group"><label class="form-label">Precio (Bs.)</label><input class="form-control" type="number" id="pPrecio" min="0" placeholder="150.00"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Stock inicial</label><input class="form-control" type="number" id="pStock" min="0" placeholder="0"></div>
          <div class="form-group"><label class="form-label">Stock mínimo</label><input class="form-control" type="number" id="pStockMin" min="0" placeholder="5"></div>
        </div>
        <div class="form-group"><label class="form-label">Descripción</label><textarea class="form-control" id="pDesc" placeholder="Descripción del producto..."></textarea></div>
      </form>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="ProductosPage.saveCreate()">Crear Producto</button>
    `);
    window._prodCatsForm = cats;
  },

  onCatChange(cat) {
    const cats = window._prodCatsForm || {};
    const subs = cats[cat] || [];
    const sel = document.getElementById('pSubcat');
    if (!sel) return;
    sel.innerHTML = subs.map(s => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('');
  },

  async saveCreate() {
    const body = {
      sku:           document.getElementById('pSku').value.trim().toUpperCase(),
      nombre:        document.getElementById('pNombre').value.trim(),
      categoria:     document.getElementById('pCat').value,
      subcategoria:  document.getElementById('pSubcat').value,
      marca_repuesto:document.getElementById('pMarca').value.trim(),
      precio:        parseFloat(document.getElementById('pPrecio').value) || 0,
      stock:         parseInt(document.getElementById('pStock').value) || 0,
      stock_minimo:  parseInt(document.getElementById('pStockMin').value) || 0,
      descripcion:   document.getElementById('pDesc').value.trim(),
    };
    if (!body.sku || !body.nombre) { Toast.error('SKU y nombre son requeridos'); return; }
    try {
      await API.post('/productos', body);
      Modal.close();
      Toast.success(`Producto "${body.nombre}" creado correctamente`);
      this.loadTable();
    } catch(e) { Toast.error(e.message); }
  },

  async openEdit(sku) {
    try {
      const p = await API.get(`/productos/${encodeURIComponent(sku)}`);
      const cats = await this.getCatsForForm();
      const catOpts = Object.keys(cats).map(c => `<option value="${escHtml(c)}" ${c===p.categoria?'selected':''}>${escHtml(c)}</option>`).join('');
      const subs = cats[p.categoria] || [];
      const subOpts = subs.map(s => `<option value="${escHtml(s)}" ${s===p.subcategoria?'selected':''}>${escHtml(s)}</option>`).join('');

      Modal.open(`✏️ Editar: ${escHtml(p.nombre)}`, `
        <form id="formEditProd">
          <div class="form-group"><label class="form-label">SKU</label><input class="form-control" value="${escHtml(p.sku)}" disabled style="opacity:0.6;cursor:not-allowed"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Nombre *</label><input class="form-control" id="epNombre" value="${escHtml(p.nombre)}" required></div>
            <div class="form-group"><label class="form-label">Marca del repuesto</label><input class="form-control" id="epMarca" value="${escHtml(p.marca_repuesto||'')}"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Categoría</label>
              <select class="form-control" id="epCat" onchange="ProductosPage.onCatChangeEdit(this.value)">
                <option value="">— Seleccionar —</option>${catOpts}
              </select>
            </div>
            <div class="form-group"><label class="form-label">Subcategoría</label>
              <select class="form-control" id="epSubcat">${subOpts}</select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Precio (Bs.)</label><input class="form-control" type="number" id="epPrecio" value="${p.precio||0}" min="0"></div>
            <div class="form-group"><label class="form-label">Stock mínimo</label><input class="form-control" type="number" id="epStockMin" value="${p.stock_minimo||0}" min="0"></div>
          </div>
          <div class="form-group"><label class="form-label">Stock actual</label>
            <div style="display:flex;align-items:center;gap:8px">
              <input class="form-control" value="${p.stock}" disabled style="opacity:0.6;cursor:not-allowed">
              <button type="button" class="btn btn-secondary btn-sm" onclick="Modal.close();ProductosPage.openMovimiento('${escHtml(p.sku)}','${escHtml(p.nombre)}',${p.stock})">📦 Ajustar</button>
            </div>
          </div>
          <div class="form-group"><label class="form-label">Descripción</label><textarea class="form-control" id="epDesc">${escHtml(p.descripcion||'')}</textarea></div>
        </form>
      `, `
        <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
        <button class="btn btn-primary" onclick="ProductosPage.saveEdit('${escHtml(sku)}')">Guardar Cambios</button>
      `);
      window._editCatsForm = cats;
    } catch(e) { Toast.error(e.message); }
  },

  onCatChangeEdit(cat) {
    const cats = window._editCatsForm || {};
    const subs = cats[cat] || [];
    const sel = document.getElementById('epSubcat');
    if (!sel) return;
    sel.innerHTML = subs.map(s => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('');
  },

  async saveEdit(sku) {
    const body = {
      nombre:        document.getElementById('epNombre').value.trim(),
      categoria:     document.getElementById('epCat').value,
      subcategoria:  document.getElementById('epSubcat').value,
      marca_repuesto:document.getElementById('epMarca').value.trim(),
      precio:        parseFloat(document.getElementById('epPrecio').value) || 0,
      stock_minimo:  parseInt(document.getElementById('epStockMin').value) || 0,
      descripcion:   document.getElementById('epDesc').value.trim(),
    };
    try {
      await API.put(`/productos/${encodeURIComponent(sku)}`, body);
      Modal.close();
      Toast.success('Producto actualizado correctamente');
      this.loadTable();
    } catch(e) { Toast.error(e.message); }
  },

  openMovimiento(sku, nombre, stockActual) {
    Modal.open(`📦 Movimiento de Stock — ${escHtml(nombre)}`, `
      <div style="margin-bottom:16px;padding:12px 16px;background:var(--surface2);border-radius:8px;font-size:13px">
        <span style="color:var(--text-muted)">Stock actual:</span>
        <strong style="margin-left:8px;font-size:18px;color:var(--accent)">${stockActual}</strong>
      </div>
      <div class="form-group">
        <label class="form-label">Tipo de movimiento</label>
        <select class="form-control" id="movTipo" onchange="ProductosPage.onMovTipoChange()">
          <option value="entrada">🟢 Entrada (compra / recepción)</option>
          <option value="salida">🔴 Salida (venta / despacho)</option>
          <option value="ajuste">🟡 Ajuste manual (nuevo valor absoluto)</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" id="movCantLabel">Cantidad a ingresar</label>
        <input class="form-control" type="number" id="movCant" min="1" placeholder="0">
      </div>
      <div class="form-group">
        <label class="form-label">Motivo / Referencia</label>
        <input class="form-control" id="movMotivo" placeholder="Ej: Factura #123, devolución...">
      </div>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="ProductosPage.saveMovimiento('${escHtml(sku)}')">Registrar</button>
    `);
  },

  onMovTipoChange() {
    const tipo = document.getElementById('movTipo')?.value;
    const labels = { entrada: 'Cantidad a ingresar', salida: 'Cantidad a salir', ajuste: 'Nuevo stock absoluto' };
    const el = document.getElementById('movCantLabel');
    if (el) el.textContent = labels[tipo] || 'Cantidad';
  },

  async saveMovimiento(sku) {
    const tipo    = document.getElementById('movTipo').value;
    const cantidad= parseInt(document.getElementById('movCant').value);
    const motivo  = document.getElementById('movMotivo').value.trim();
    if (!cantidad || cantidad < 0) { Toast.error('Ingresa una cantidad válida'); return; }
    try {
      const res = await API.post('/movimientos', { sku, tipo, cantidad, motivo });
      Modal.close();
      Toast.success(`Stock actualizado: ${res.stock_anterior} → ${res.stock_nuevo}`);
      this.loadTable();
      refreshAlertBadge();
    } catch(e) { Toast.error(e.message); }
  },

  eliminar(sku) {
    confirmDialog(`¿Eliminar el producto <strong>${escHtml(sku)}</strong>? Esta acción no elimina el historial de movimientos.`, async () => {
      try {
        await API.delete(`/productos/${encodeURIComponent(sku)}`);
        Toast.success('Producto eliminado');
        this.loadTable();
        refreshAlertBadge();
      } catch(e) { Toast.error(e.message); }
    });
  }
};
