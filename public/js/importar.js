/* ═══════════════════════════════════════════════════════
   importar.js — Importación desde Excel
   ═══════════════════════════════════════════════════════ */
window.ImportarPage = {
  render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <div><h1>📥 Importar desde Excel</h1><div class="sub">Carga masiva de productos, aplicaciones y categorías</div></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 340px;gap:20px;align-items:start">
        <div>
          <!-- Dropzone -->
          <div class="dropzone" id="dropzone" onclick="document.getElementById('fileInput').click()">
            <input type="file" id="fileInput" accept=".xlsx,.xls" onchange="ImportarPage.handleFile(this.files[0])">
            <div class="dropzone-icon">📊</div>
            <div class="dropzone-title">Arrastra tu archivo Excel aquí</div>
            <div class="dropzone-sub">O haz clic para seleccionar desde tu equipo<br><small style="color:var(--text-subtle)">Formatos: .xlsx · .xls · Máx 50MB</small></div>
            <button class="btn btn-primary" type="button">Seleccionar archivo</button>
          </div>

          <!-- Resultado -->
          <div id="importResult" style="display:none;margin-top:20px"></div>
        </div>

        <!-- Instrucciones -->
        <div class="card">
          <div class="card-header"><span class="card-title">📋 Formato del Excel</span></div>
          <div class="card-body" style="font-size:13px">
            <p style="color:var(--text-muted);margin-bottom:16px">El archivo debe tener las siguientes hojas:</p>

            <div style="margin-bottom:16px">
              <div style="font-weight:700;color:var(--accent);margin-bottom:8px">Hoja: CATEGORIAS</div>
              <div style="font-size:12px;color:var(--text-muted);line-height:1.8">
                • Categoria<br>• Subcategoria<br>• Codigo
              </div>
            </div>

            <div style="margin-bottom:16px">
              <div style="font-weight:700;color:var(--info);margin-bottom:8px">Hoja: PLANTILLA_PRODUCTOS</div>
              <div style="font-size:12px;color:var(--text-muted);line-height:1.8">
                • SKU <span style="color:var(--danger)">*</span><br>
                • Nombre <span style="color:var(--danger)">*</span><br>
                • Categoria<br>• Subcategoria<br>• Marca Repuesto<br>• Precio<br>• Stock<br>• Descripcion
              </div>
            </div>

            <div>
              <div style="font-weight:700;color:var(--success);margin-bottom:8px">Hoja: PLANTILLA_APLICACIONES</div>
              <div style="font-size:12px;color:var(--text-muted);line-height:1.8">
                • SKU <span style="color:var(--danger)">*</span><br>
                • Marca Moto <span style="color:var(--danger)">*</span><br>
                • Modelo <span style="color:var(--danger)">*</span><br>
                • Cilindrada<br>• Año
              </div>
            </div>

            <div style="margin-top:16px;padding:12px;background:var(--accent-dim);border-radius:8px;font-size:12px;color:var(--accent)">
              💡 El SKU es clave única. Si un SKU ya existe, el producto se actualiza (no se duplica).
            </div>

            <div style="margin-top:10px;padding:12px;background:var(--info-dim);border-radius:8px;font-size:12px;color:var(--info)">
              ℹ️ También soporta hojas con nombre <strong>PRODUCTOS</strong> y <strong>APLICACIONES</strong> (sin prefijo PLANTILLA_).
            </div>
          </div>
        </div>
      </div>
    `;

    // Drag & Drop
    const dz = document.getElementById('dropzone');
    dz.addEventListener('dragover',  e => { e.preventDefault(); dz.classList.add('dragging'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragging'));
    dz.addEventListener('drop', e => {
      e.preventDefault();
      dz.classList.remove('dragging');
      const file = e.dataTransfer.files[0];
      if (file) this.handleFile(file);
    });
  },

  async handleFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls'].includes(ext)) { Toast.error('Solo se aceptan archivos Excel (.xlsx, .xls)'); return; }

    const dropzone = document.getElementById('dropzone');
    dropzone.innerHTML = `<div class="spinner"></div><p style="margin-top:12px;color:var(--text-muted)">Importando ${file.name}...</p>`;

    const formData = new FormData();
    formData.append('excel', file);

    try {
      const res = await fetch('/api/import/excel', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const r = data.resultado;
      document.getElementById('importResult').style.display = 'block';
      document.getElementById('importResult').innerHTML = `
        <div class="card">
          <div class="card-header"><span class="card-title">✅ Importación completada — ${file.name}</span></div>
          <div class="card-body">
            ${this.renderSection('🗂️ Categorías', r.categorias)}
            ${this.renderSection('📦 Productos', r.productos, true)}
            ${this.renderSection('🔗 Compatibilidades', r.aplicaciones, false, true)}
          </div>
        </div>
      `;
      Toast.success('Importación completada correctamente');
      refreshAlertBadge();
    } catch(e) {
      Toast.error('Error al importar: ' + e.message);
    }

    // Restore dropzone
    dropzone.innerHTML = `
      <input type="file" id="fileInput" accept=".xlsx,.xls" onchange="ImportarPage.handleFile(this.files[0])">
      <div class="dropzone-icon">📊</div>
      <div class="dropzone-title">Importar otro archivo</div>
      <div class="dropzone-sub">Arrastra o haz clic para seleccionar</div>
      <button class="btn btn-primary" type="button" onclick="document.getElementById('fileInput').click()">Seleccionar archivo</button>
    `;
    dropzone.addEventListener('click', () => document.getElementById('fileInput')?.click());
  },

  renderSection(title, stats, isProductos = false, isApps = false) {
    const mainStat = isApps
      ? `<div class="import-stat"><span class="badge badge-success">✔ ${stats.agregadas} agregadas</span></div><div class="import-stat"><span class="badge badge-muted">↷ ${stats.omitidas} ya existían</span></div>`
      : `<div class="import-stat"><span class="badge badge-success">✔ ${stats.agregadas} nuevas</span></div><div class="import-stat"><span class="badge badge-info">↻ ${stats.actualizadas} actualizadas</span></div>`;

    return `<div class="import-section">
      <h4>${title}</h4>
      <div class="import-stats">
        ${mainStat}
        ${stats.errores?.length ? `<div class="import-stat"><span class="badge badge-danger">✗ ${stats.errores.length} errores</span></div>` : ''}
      </div>
      ${stats.errores?.length ? `<div class="import-errors">${stats.errores.slice(0,10).map(e => `<div class="import-error-item">⚠ ${escHtml(e)}</div>`).join('')}${stats.errores.length>10?`<div class="import-error-item" style="color:var(--text-muted)">...y ${stats.errores.length-10} más</div>`:''}</div>` : ''}
    </div>`;
  }
};
