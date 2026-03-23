/* ═══════════════════════════════════════════════════════
   dashboard.js — Panel principal con métricas
   ═══════════════════════════════════════════════════════ */
window.DashboardPage = {
  async render() {
    const content = document.getElementById('pageContent');
    try {
      const d = await API.get('/dashboard');

      const valorFmt = formatCurrency(d.valorInventario);

      content.innerHTML = `
        <!-- Metric Cards -->
        <div class="page-header">
          <div>
            <h1>📊 Dashboard</h1>
            <div class="sub">Resumen del inventario en tiempo real</div>
          </div>
          <div class="page-header-actions">
            <button class="btn btn-secondary btn-sm" onclick="DashboardPage.render()">🔄 Actualizar</button>
          </div>
        </div>

        <div class="cards-grid">
          <div class="metric-card accent">
            <div class="metric-icon">📦</div>
            <div class="metric-value" id="m-total">0</div>
            <div class="metric-label">Productos registrados</div>
            <div class="metric-sub">${d.totalCategorias} categorías · ${d.totalAplicaciones} compatibilidades</div>
          </div>
          <div class="metric-card success">
            <div class="metric-icon">💰</div>
            <div class="metric-value" style="font-size:22px" id="m-valor">$0</div>
            <div class="metric-label">Valor del inventario</div>
            <div class="metric-sub">Precio × stock actual</div>
          </div>
          <div class="metric-card warning">
            <div class="metric-icon">⚠️</div>
            <div class="metric-value" id="m-bajo">0</div>
            <div class="metric-label">Stock bajo</div>
            <div class="metric-sub">En o por debajo del mínimo</div>
          </div>
          <div class="metric-card danger">
            <div class="metric-icon">🚨</div>
            <div class="metric-value" id="m-sin">0</div>
            <div class="metric-label">Sin stock</div>
            <div class="metric-sub">Reposición urgente</div>
          </div>
        </div>

        <div class="dash-grid">
          <!-- Por Categoría -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">📁 Productos por Categoría</span>
            </div>
            <div class="card-body">
              ${d.porCategoria.length ? (() => {
                const max = d.porCategoria[0].cantidad;
                return d.porCategoria.map(c => `
                  <div class="category-bar">
                    <div class="category-bar-label" title="${escHtml(c.categoria)}">${escHtml(c.categoria)}</div>
                    <div class="category-bar-track">
                      <div class="category-bar-fill" style="width:${(c.cantidad/max*100).toFixed(1)}%"></div>
                    </div>
                    <div class="category-bar-val">${c.cantidad}</div>
                  </div>
                `).join('');
              })() : '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px 0">Sin datos. Importa tu Excel para comenzar.</p>'}
            </div>
          </div>

          <!-- Últimos Movimientos -->
          <div class="card">
            <div class="card-header">
              <span class="card-title">📋 Últimos Movimientos</span>
              <button class="btn btn-ghost btn-sm" onclick="navigate('movimientos')">Ver todos →</button>
            </div>
            <div class="card-body">
              ${d.ultimosMovimientos.length ? d.ultimosMovimientos.map(m => {
                const tipoIcon = { entrada:'🟢', salida:'🔴', ajuste:'🟡' };
                const tipoColor = { entrada: 'var(--success)', salida: 'var(--danger)', ajuste: 'var(--warning)' };
                return `<div class="movement-row">
                  <div class="mov-type">
                    <span class="badge badge-${m.tipo==='entrada'?'success':m.tipo==='salida'?'danger':'warning'}">${m.tipo}</span>
                  </div>
                  <div class="mov-name">${escHtml(m.nombre_producto)}</div>
                  <div class="mov-qty" style="color:${tipoColor[m.tipo]}">${m.tipo==='salida'?'-':'+'} ${m.cantidad}</div>
                  <div class="mov-date">${formatDate(m.fecha)}</div>
                </div>`;
              }).join('') : '<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px 0">Sin movimientos registrados</p>'}
            </div>
          </div>

          <!-- Alertas urgentes -->
          ${d.alertas.length ? `
          <div class="card" style="grid-column: 1 / -1;">
            <div class="card-header">
              <span class="card-title">🔔 Alertas de Stock</span>
              <button class="btn btn-ghost btn-sm" onclick="navigate('alertas')">Ver todas →</button>
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr>
                  <th>SKU</th><th>Producto</th><th>Stock actual</th><th>Stock mínimo</th><th>Estado</th>
                </tr></thead>
                <tbody>
                  ${d.alertas.map(p => `<tr>
                    <td class="sku-cell">${escHtml(p.sku)}</td>
                    <td>${escHtml(p.nombre)}</td>
                    <td><span class="stock-indicator"><span class="stock-dot ${p.stock===0?'none':'low'}"></span>${p.stock}</span></td>
                    <td>${p.stock_minimo || '—'}</td>
                    <td>${p.stock===0?'<span class="badge badge-danger">Sin stock</span>':'<span class="badge badge-warning">Stock bajo</span>'}</td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>` : ''}
        </div>
      `;

      // Animate numbers
      animateNumber(document.getElementById('m-total'), d.totalProductos);
      animateNumber(document.getElementById('m-bajo'),  d.stockBajo);
      animateNumber(document.getElementById('m-sin'),   d.sinStock);
      document.getElementById('m-valor').textContent = valorFmt;

    } catch(e) {
      content.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Error al cargar dashboard</h3><p>${e.message}</p></div>`;
    }
  }
};
