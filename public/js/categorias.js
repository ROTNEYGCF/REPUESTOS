/* ═══════════════════════════════════════════════════════
   categorias.js — Gestión de categorías y subcategorías
   ═══════════════════════════════════════════════════════ */
window.CategoriasPage = {
  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>🗂️ Categorías</h1><div class="sub">Organización del catálogo por categorías y subcategorías</div></div>
        <div class="page-header-actions">
          <button class="btn btn-primary" onclick="CategoriasPage.openCreate()">+ Nueva Categoría</button>
        </div>
      </div>
      <div id="catContent"><div class="page-loading"><div class="spinner"></div></div></div>
    `;
    await this.load();
  },

  async load() {
    const el = document.getElementById('catContent');
    if (!el) return;
    try {
      const cats = await API.get('/categorias/grouped');
      const all  = await API.get('/categorias');
      const keys = Object.keys(cats);

      if (!keys.length) {
        el.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">🗂️</div>
            <h3>Sin categorías</h3>
            <p>Créalas manualmente o importa tu Excel para añadirlas automáticamente</p>
          </div>
        `;
        return;
      }

      el.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px">
          ${keys.map(cat => {
            const subs = cats[cat];
            return `<div class="card">
              <div class="card-header">
                <span class="card-title" style="color:var(--accent)">📁 ${escHtml(cat)}</span>
                <span class="badge badge-muted">${subs.length} subcategorías</span>
              </div>
              <div class="card-body" style="padding:12px 16px">
                ${subs.map(s => {
                  const row = all.find(r => r.categoria === cat && r.subcategoria === s);
                  return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--border)">
                    <span class="badge badge-muted" style="font-size:11px">${row?.codigo||'—'}</span>
                    <span style="flex:1;font-size:13px">${escHtml(s)}</span>
                    <button class="btn btn-ghost btn-icon" title="Eliminar" onclick="CategoriasPage.eliminar(${row?.id})">🗑️</button>
                  </div>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
    } catch(e) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Error</h3><p>${e.message}</p></div>`;
    }
  },

  openCreate() {
    Modal.open('➕ Nueva Categoría', `
      <div class="form-row">
        <div class="form-group"><label class="form-label">Categoría *</label><input class="form-control" id="ncCat" placeholder="Motor, Frenos, Transmisión..."></div>
        <div class="form-group"><label class="form-label">Subcategoría *</label><input class="form-control" id="ncSub" placeholder="Pistón, Pastillas..."></div>
      </div>
      <div class="form-group"><label class="form-label">Código</label><input class="form-control" id="ncCod" placeholder="MTR-PIS, FRN-PAS..."></div>
    `, `
      <button class="btn btn-secondary" onclick="Modal.close()">Cancelar</button>
      <button class="btn btn-primary" onclick="CategoriasPage.saveCreate()">Crear</button>
    `);
  },

  async saveCreate() {
    const c = document.getElementById('ncCat').value.trim();
    const s = document.getElementById('ncSub').value.trim();
    const cod = document.getElementById('ncCod').value.trim();
    if (!c || !s) { Toast.error('Categoría y subcategoría son requeridas'); return; }
    try {
      await API.post('/categorias', { categoria: c, subcategoria: s, codigo: cod });
      Modal.close();
      Toast.success('Categoría creada');
      this.load();
    } catch(e) { Toast.error(e.message); }
  },

  eliminar(id) {
    if (!id) return;
    confirmDialog('¿Eliminar esta categoría? Solo se elimina el registro, no los productos asociados.', async () => {
      try {
        await API.delete(`/categorias/${id}`);
        Toast.success('Categoría eliminada');
        this.load();
      } catch(e) { Toast.error(e.message); }
    });
  }
};
