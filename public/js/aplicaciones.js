/* ═══════════════════════════════════════════════════════
   aplicaciones.js — Gestión de compatibilidad de piezas
   ═══════════════════════════════════════════════════════ */
window.AplicacionesPage = {
  selectedSku: '',

  setSku(sku) {
    this.selectedSku = sku;
    this.render();
  },

  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>🔗 Compatibilidad de Piezas</h1><div class="sub">Asocia productos con múltiples motocicletas</div></div>
      </div>

      <div class="aplicaciones-grid">
        <!-- Panel izquierdo: selector -->
        <div class="card">
          <div class="card-header"><span class="card-title">🔍 Buscar Pieza</span></div>
          <div class="card-body">
            <div class="form-group">
              <label class="form-label">SKU o nombre del producto</label>
              <input class="form-control" id="apSkuInput" placeholder="Escribe para buscar..." value="${escHtml(this.selectedSku)}">
              <div id="apSkuResults" style="margin-top:8px"></div>
            </div>
            <div id="apSelectedInfo" style="display:none;margin-top:12px;padding:12px;background:var(--surface2);border-radius:8px;font-size:13px">
              <div style="font-weight:600" id="apSelNombre"></div>
              <div class="sku-cell" id="apSelSku"></div>
              <div style="color:var(--text-muted);margin-top:4px" id="apSelCat"></div>
            </div>
          </div>
        </div>

        <!-- Panel derecho: compatibilidades -->
        <div>
          <div class="card" id="apCompatCard" style="display:${this.selectedSku ? 'block' : 'none'}">
            <div class="card-header">
              <span class="card-title">🏍️ Motocicletas compatibles</span>
              <button class="btn btn-primary btn-sm" onclick="AplicacionesPage.openAddCompat()">+ Agregar</button>
            </div>
            <div id="apCompatList">
              <div class="page-loading"><div class="spinner"></div></div>
            </div>
          </div>
          ${!this.selectedSku ? `
          <div class="empty-state" style="margin-top:40px">
            <div class="empty-state-icon">🔍</div>
            <h3>Selecciona un producto</h3>
            <p>Busca una pieza para ver y gestionar sus compatibilidades</p>
          </div>` : ''}

          <!-- Búsqueda inversa: productos por moto -->
          <div class="card" style="margin-top:20px">
            <div class="card-header"><span class="card-title">🔄 Buscar piezas por motocicleta</span></div>
            <div class="card-body">
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Marca</label>
                  <input class="form-control" id="buscarMarca" placeholder="Honda, Yamaha...">
                </div>
                <div class="form-group">
                  <label class="form-label">Modelo</label>
                  <input class="form-control" id="buscarModelo" placeholder="CG 150, YBR 125...">
                </div>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="AplicacionesPage.buscarPorMoto()">🔍 Buscar piezas</button>
            </div>
            <div id="apMotoResults"></div>
          </div>
        </div>
      </div>
    `;

    this.initSkuSearch();
    if (this.selectedSku) {
      await this.loadCompat(this.selectedSku);
      await this.loadSelectedInfo(this.selectedSku);
    }
  },

  initSkuSearch() {
    const input = document.getElementById('apSkuInput');
    if (!input) return;
    let timer;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (!q) return;
      timer = setTimeout(async () => {
        try {
          const data = await API.get(`/productos?q=${encodeURIComponent(q)}&limit=6`);
          const res = document.getElementById('apSkuResults');
          if (!res) return;
          res.innerHTML = data.data.map(p => `
            <div style="padding:8px 10px;background:var(--surface2);border-radius:6px;margin-bottom:4px;cursor:pointer;transition:background 0.15s"
                 onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background='var(--surface2)'"
                 onclick="AplicacionesPage.selectSku('${escHtml(p.sku)}', '${escHtml(p.nombre)}', '${escHtml(p.categoria||'')}')">
              <div style="font-size:12px;color:var(--accent)">${escHtml(p.sku)}</div>
              <div style="font-size:13px">${escHtml(p.nombre)}</div>
            </div>
          `).join('');
        } catch(_) {}
      }, 300);
    });
  },

  async selectSku(sku, nombre, cat) {
    this.selectedSku = sku;
    const input = document.getElementById('apSkuInput');
    if (input) input.value = sku;
    const results = document.getElementById('apSkuResults');
    if (results) results.innerHTML = '';
    document.getElementById('apSelectedInfo').style.display = 'block';
    document.getElementById('apSelNombre').textContent = nombre;
    document.getElementById('apSelSku').textContent = sku;
    document.getElementById('apSelCat').textContent = cat;
    document.getElementById('apCompatCard').style.display = 'block';
    await this.loadCompat(sku);
  },

  async loadSelectedInfo(sku) {
    try {
      const p = await API.get(`/productos/${encodeURIComponent(sku)}`);
      document.getElementById('apSelectedInfo').style.display = 'block';
      document.getElementById('apSelNombre').textContent = p.nombre;
      document.getElementById('apSelSku').textContent = p.sku;
      document.getElementById('apSelCat').textContent = `${p.categoria||''} ${p.subcategoria?'/ '+p.subcategoria:''}`;
    } catch(_) {}
  },

  async loadCompat(sku) {
    const list = document.getElementById('apCompatList');
    if (!list) return;
    try {
      const rows = await API.get(`/aplicaciones?sku=${encodeURIComponent(sku)}`);
      if (!rows.length) {
        list.innerHTML = `<div class="empty-state" style="padding:30px 20px"><div class="empty-state-icon" style="font-size:32px">🏍️</div><h3>Sin compatibilidades</h3><p>Agrega la primera motocicleta compatible</p></div>`;
        return;
      }
      list.innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>Marca</th><th>Modelo</th><th>Cilindrada</th><th>Año</th><th>Acción</th></tr></thead>
        <tbody>
          ${rows.map(r => `<tr>
            <td><span class="badge badge-info">${escHtml(r.marca_moto)}</span></td>
            <td>${escHtml(r.modelo)}</td>
            <td>${escHtml(r.cilindrada)||'—'}</td>
            <td>${escHtml(r.anio)||'—'}</td>
            <td><button class="btn btn-ghost btn-icon" title="Eliminar" onclick="AplicacionesPage.eliminarCompat(${r.id})">🗑️</button></td>
          </tr>`).join('')}
        </tbody>
      </table></div>`;
    } catch(e) {
      list.innerHTML = `<p style="color:var(--danger);padding:16px">${e.message}</p>`;
    }
  },

  openAddCompat() {
    if (!this.selectedSku) { Toast.warning('Selecciona un producto primero'); return; }
    Modal.open('➕ Agregar Compatibilidad', `
      <p style="margin-bottom:16px;font-size:13px;color:var(--text-muted)">Producto: <strong style="color:var(--accent)">${escHtml(this.selectedSku)}</strong></p>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Marca Moto *</label>
          <select class="form-control" id="acMarca">
            <option value="">Seleccionar...</option>
            <option>Honda</option><option>Yamaha</option><option>TVS</option><option>Bajaj</option><option>Boxer</option><option>Suzuki</option><option>Kawasaki</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label">Modelo *</label><input class="form-control" id="acModelo" placeholder="CG 150, YBR 125, Apache..."></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label class="form-label">Cilindrada</label><input class="form-control" id="acCilindrada" placeholder="150cc, 125cc..."></div>
        <div class="form-group"><label class="form-label">Año</label><input class="form-control" id="acAnio" placeholder="2020, 2019-2023..."></div>
      </div>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="AplicacionesPage.saveCompat()">Agregar</button>
    `);
  },

  async saveCompat() {
    const marca = document.getElementById('acMarca').value;
    const modelo = document.getElementById('acModelo').value.trim();
    if (!marca || !modelo) { Toast.error('Marca y modelo son requeridos'); return; }
    try {
      await API.post('/aplicaciones', {
        sku: this.selectedSku, marca_moto: marca, modelo,
        cilindrada: document.getElementById('acCilindrada').value.trim(),
        anio: document.getElementById('acAnio').value.trim(),
      });
      Modal.close();
      Toast.success('Compatibilidad agregada');
      await this.loadCompat(this.selectedSku);
    } catch(e) { Toast.error(e.message); }
  },

  eliminarCompat(id) {
    confirmDialog('¿Eliminar esta compatibilidad?', async () => {
      try {
        await API.delete(`/aplicaciones/${id}`);
        Toast.success('Compatibilidad eliminada');
        await this.loadCompat(this.selectedSku);
      } catch(e) { Toast.error(e.message); }
    });
  },

  async buscarPorMoto() {
    const marca  = document.getElementById('buscarMarca').value.trim();
    const modelo = document.getElementById('buscarModelo').value.trim();
    if (!marca && !modelo) { Toast.warning('Ingresa al menos marca o modelo'); return; }
    const res = document.getElementById('apMotoResults');
    res.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;
    try {
      const params = new URLSearchParams();
      if (marca) params.set('marca_moto', marca);
      if (modelo) params.set('modelo', modelo);
      const rows = await API.get(`/aplicaciones?${params}`);
      if (!rows.length) {
        res.innerHTML = `<div class="card-body" style="text-align:center;color:var(--text-muted);font-size:13px">Sin resultados para esa motocicleta</div>`;
        return;
      }
      res.innerHTML = `<div class="table-wrap"><table>
        <thead><tr><th>SKU</th><th>Producto</th><th>Marca</th><th>Modelo</th><th>Cilindrada</th><th>Año</th></tr></thead>
        <tbody>
          ${rows.map(r => `<tr>
            <td class="sku-cell">${escHtml(r.sku)}</td>
            <td>${escHtml(r.nombre_producto)}</td>
            <td><span class="badge badge-info">${escHtml(r.marca_moto)}</span></td>
            <td>${escHtml(r.modelo)}</td>
            <td>${escHtml(r.cilindrada)||'—'}</td>
            <td>${escHtml(r.anio)||'—'}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>`;
    } catch(e) { res.innerHTML = `<p style="color:var(--danger);padding:16px">${e.message}</p>`; }
  }
};
