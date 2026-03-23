/* ═══════════════════════════════════════════════════════
   movimientos.js — Historial y registro de movimientos
   ═══════════════════════════════════════════════════════ */
window.MovimientosPage = {
  filters: { sku:'', tipo:'', desde:'', hasta:'' },
  currentPage: 1,

  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>📋 Movimientos de Stock</h1><div class="sub">Historial completo de entradas, salidas y ajustes</div></div>
        <div class="page-header-actions">
          <button class="btn btn-primary" onclick="MovimientosPage.openRegistrar()">+ Registrar Movimiento</button>
        </div>
      </div>

      <!-- Quick registro -->
      <div class="card" style="margin-bottom:20px">
        <div class="card-header"><span class="card-title">⚡ Registro rápido</span></div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:12px;align-items:end;flex-wrap:wrap">
            <div class="form-group" style="margin:0">
              <label class="form-label">Producto (SKU o nombre)</label>
              <input class="form-control" id="qrSku" placeholder="Buscar producto...">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Tipo</label>
              <select class="form-control" id="qrTipo">
                <option value="entrada">🟢 Entrada</option>
                <option value="salida">🔴 Salida</option>
                <option value="ajuste">🟡 Ajuste</option>
              </select>
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Cantidad</label>
              <input class="form-control" type="number" id="qrCant" min="1" placeholder="0">
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Motivo</label>
              <input class="form-control" id="qrMotivo" placeholder="Opcional">
            </div>
            <button class="btn btn-primary" style="height:38px;align-self:end" onclick="MovimientosPage.saveQuick()">Registrar</button>
          </div>
          <div id="qrSkuSug" style="margin-top:8px"></div>
        </div>
      </div>

      <!-- Filtros -->
      <div class="filters-bar">
        <input type="text" id="movFilterSku" placeholder="🔍 SKU o producto..." value="${escHtml(this.filters.sku)}">
        <select id="movFilterTipo">
          <option value="">Todos los tipos</option>
          <option value="entrada" ${this.filters.tipo==='entrada'?'selected':''}>🟢 Entradas</option>
          <option value="salida" ${this.filters.tipo==='salida'?'selected':''}>🔴 Salidas</option>
          <option value="ajuste" ${this.filters.tipo==='ajuste'?'selected':''}>🟡 Ajustes</option>
        </select>
        <input type="date" id="movDesde" value="${this.filters.desde}" style="color:var(--text)">
        <input type="date" id="movHasta" value="${this.filters.hasta}" style="color:var(--text)">
        <button class="btn btn-secondary btn-sm" onclick="MovimientosPage.clearFilters()">✕ Limpiar</button>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>#</th><th>Fecha</th><th>SKU</th><th>Producto</th>
              <th>Tipo</th><th>Cantidad</th><th>Motivo</th><th>Usuario</th>
            </tr></thead>
            <tbody id="movBody">
              <tr><td colspan="8"><div class="page-loading"><div class="spinner"></div></div></td></tr>
            </tbody>
          </table>
        </div>
        <div id="movPagination" class="pagination"></div>
      </div>
    `;

    this.initQuickSearch();
    this.initFilters();
    await this.loadTable();
  },

  initQuickSearch() {
    const input = document.getElementById('qrSku');
    if (!input) return;
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      const sug = document.getElementById('qrSkuSug');
      if (!q || q.length < 2) { sug.innerHTML = ''; return; }
      timer = setTimeout(async () => {
        try {
          const data = await API.get(`/productos?q=${encodeURIComponent(q)}&limit=5`);
          sug.innerHTML = data.data.map(p => `
            <div style="display:inline-block;margin:3px;padding:4px 10px;background:var(--surface2);border-radius:6px;cursor:pointer;font-size:12px;border:1px solid var(--border);transition:all 0.15s"
                 onmouseover="this.style.borderColor='var(--accent)'" onmouseout="this.style.borderColor='var(--border)'"
                 onclick="document.getElementById('qrSku').value='${escHtml(p.sku)}';document.getElementById('qrSkuSug').innerHTML=''">
              <span style="color:var(--accent)">${escHtml(p.sku)}</span> — ${escHtml(p.nombre.substring(0,30))}
            </div>
          `).join('');
        } catch(_) {}
      }, 300);
    });
  },

  initFilters() {
    let timer;
    document.getElementById('movFilterSku').addEventListener('input', e => {
      clearTimeout(timer);
      timer = setTimeout(() => { this.filters.sku = e.target.value; this.currentPage=1; this.loadTable(); }, 350);
    });
    document.getElementById('movFilterTipo').addEventListener('change', e => {
      this.filters.tipo = e.target.value; this.currentPage=1; this.loadTable();
    });
    document.getElementById('movDesde').addEventListener('change', e => {
      this.filters.desde = e.target.value; this.currentPage=1; this.loadTable();
    });
    document.getElementById('movHasta').addEventListener('change', e => {
      this.filters.hasta = e.target.value; this.currentPage=1; this.loadTable();
    });
  },

  async saveQuick() {
    const sku    = document.getElementById('qrSku').value.trim().toUpperCase();
    const tipo   = document.getElementById('qrTipo').value;
    const cant   = parseInt(document.getElementById('qrCant').value);
    const motivo = document.getElementById('qrMotivo').value.trim();
    if (!sku) { Toast.warning('Ingresa el SKU del producto'); return; }
    if (!cant || cant <= 0) { Toast.warning('Ingresa una cantidad válida'); return; }
    try {
      const res = await API.post('/movimientos', { sku, tipo, cantidad: cant, motivo });
      Toast.success(`Stock: ${res.stock_anterior} → ${res.stock_nuevo}`);
      document.getElementById('qrCant').value = '';
      document.getElementById('qrMotivo').value = '';
      document.getElementById('qrSkuSug').innerHTML = '';
      this.loadTable();
      refreshAlertBadge();
    } catch(e) { Toast.error(e.message); }
  },

  async loadTable() {
    const tbody = document.getElementById('movBody');
    if (!tbody) return;
    const params = new URLSearchParams({ page: this.currentPage, limit: 40, sku: this.filters.sku, tipo: this.filters.tipo, desde: this.filters.desde, hasta: this.filters.hasta });
    try {
      const data = await API.get(`/movimientos?${params}`);
      if (!data.data.length) {
        tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-icon">📋</div><h3>Sin movimientos</h3><p>Registra entradas y salidas de stock</p></div></td></tr>`;
        document.getElementById('movPagination').innerHTML = '';
        return;
      }
      const tipoStyle = { entrada: 'badge-success', salida: 'badge-danger', ajuste: 'badge-warning' };
      tbody.innerHTML = data.data.map(m => `<tr>
        <td style="color:var(--text-subtle);font-size:12px">#${m.id}</td>
        <td style="font-size:12px;color:var(--text-muted);white-space:nowrap">${formatDate(m.fecha)}</td>
        <td class="sku-cell">${escHtml(m.sku)}</td>
        <td>${escHtml(m.nombre_producto)}</td>
        <td><span class="badge ${tipoStyle[m.tipo]}">${m.tipo}</span></td>
        <td style="font-weight:700;color:${m.tipo==='entrada'?'var(--success)':m.tipo==='salida'?'var(--danger)':'var(--warning)'}">
          ${m.tipo==='salida'?'-':'+'} ${m.cantidad}
        </td>
        <td style="color:var(--text-muted);font-size:12px">${escHtml(m.motivo)||'—'}</td>
        <td style="color:var(--text-subtle);font-size:12px">${escHtml(m.usuario)}</td>
      </tr>`).join('');
      // Pagination
      const pages = Math.ceil(data.total / data.limit);
      document.getElementById('movPagination').innerHTML = pages <= 1 ? '' :
        `<span class="page-info">${data.total} registros</span>
         <button class="page-btn" onclick="MovimientosPage.goPage(${data.page-1})" ${data.page===1?'disabled':''}>‹</button>
         <span class="page-info">Pág. ${data.page}/${pages}</span>
         <button class="page-btn" onclick="MovimientosPage.goPage(${data.page+1})" ${data.page===pages?'disabled':''}>›</button>`;
    } catch(e) {
      tbody.innerHTML = `<tr><td colspan="8" style="color:var(--danger);padding:20px;text-align:center">${e.message}</td></tr>`;
    }
  },

  goPage(p) { this.currentPage = p; this.loadTable(); },
  clearFilters() { this.filters = { sku:'', tipo:'', desde:'', hasta:'' }; this.currentPage=1; this.render(); },

  openRegistrar() {
    Modal.open('📦 Registrar Movimiento', `
      <div class="form-group"><label class="form-label">SKU del Producto *</label><input class="form-control" id="mrSku" placeholder="Ej: HON-FLT-001"></div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Tipo *</label>
          <select class="form-control" id="mrTipo">
            <option value="entrada">🟢 Entrada</option>
            <option value="salida">🔴 Salida</option>
            <option value="ajuste">🟡 Ajuste</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Cantidad *</label><input class="form-control" type="number" id="mrCant" min="1"></div>
      </div>
      <div class="form-group"><label class="form-label">Motivo</label><input class="form-control" id="mrMotivo" placeholder="Factura, devolución..."></div>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="MovimientosPage.saveModal()">Registrar</button>
    `);
  },

  async saveModal() {
    const sku  = document.getElementById('mrSku').value.trim().toUpperCase();
    const tipo = document.getElementById('mrTipo').value;
    const cant = parseInt(document.getElementById('mrCant').value);
    if (!sku || !cant) { Toast.error('SKU y cantidad son requeridos'); return; }
    try {
      const r = await API.post('/movimientos', { sku, tipo, cantidad: cant, motivo: document.getElementById('mrMotivo').value.trim() });
      Modal.close();
      Toast.success(`Movimiento registrado. Stock: ${r.stock_anterior} → ${r.stock_nuevo}`);
      this.loadTable();
      refreshAlertBadge();
    } catch(e) { Toast.error(e.message); }
  }
};
