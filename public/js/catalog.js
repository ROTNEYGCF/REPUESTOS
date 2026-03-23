/* ═══════════════════════════════════════════════════════
   catalog.js — Catálogo público de productos
   ═══════════════════════════════════════════════════════ */

const Catalog = {
  products: [],
  query: '',

  async init() {
    console.log('Catalog initializing...');
    const searchInput = document.getElementById('catalogSearch');
    if (searchInput) {
      let timeout;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(timeout);
        this.query = e.target.value;
        timeout = setTimeout(() => this.load(), 400);
      });
    }

    await this.load();
  },

  async load() {
    const container = document.getElementById('catalogContent');
    if (!container) return;

    try {
      // Normalizamos la búsqueda para el frontend
      const data = await API.get(`/productos?q=${encodeURIComponent(this.query)}&limit=100`);
      
      // Enriquecemos los productos con sus aplicaciones si no vienen completas
      this.products = await Promise.all(data.data.map(async p => {
        if (this.query && p.total_aplicaciones > 0) {
          const detail = await API.get(`/productos/${encodeURIComponent(p.sku)}`);
          return { ...p, applicationsList: detail.aplicaciones };
        }
        return p;
      }));

      this.render();
    } catch (e) {
      container.innerHTML = `<div class="empty-state"><h3>Error al cargar el catálogo</h3><p>${e.message}</p></div>`;
    }
  },

  render() {
    const container = document.getElementById('catalogContent');
    if (!container) return;

    if (this.products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <h3>No se encontraron productos</h3>
          <p>Prueba buscando por nombre, SKU o <strong>marca de moto</strong> (ej: Honda, Yamaha).</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="catalog-grid">
        ${this.products.map(p => {
          const cls = stockClass(p.stock, p.stock_minimo);
          const isAvailable = p.stock > 0;
          
          // Formatear lista de aplicaciones para vista rápida
          let appsHtml = '';
          if (p.applicationsList && p.applicationsList.length > 0) {
            const topApps = p.applicationsList.slice(0, 3);
            appsHtml = `
              <div class="product-apps">
                <small>Compatible con:</small><br>
                ${topApps.map(a => `<span class="app-tag">${a.marca_moto} ${a.modelo}</span>`).join('')}
                ${p.applicationsList.length > 3 ? `<span class="app-tag">+${p.applicationsList.length - 3} más</span>` : ''}
              </div>
            `;
          }

          return `
            <div class="product-card">
              <div class="product-sku">${escHtml(p.sku)}</div>
              <div class="product-name">${escHtml(p.nombre)}</div>
              <div class="product-meta">
                ${p.marca_repuesto ? `Marca: <strong>${escHtml(p.marca_repuesto)}</strong><br>` : ''}
                ${p.categoria ? `Categoría: ${escHtml(p.categoria)}` : ''}
              </div>
              
              ${appsHtml}

              <div class="product-footer">
                <div class="product-price">${formatCurrency(p.precio)}</div>
                <div class="product-stock">
                  <span class="stock-dot ${cls}"></span>
                  <span style="color:${isAvailable ? 'var(--success)' : 'var(--danger)'}">
                    ${isAvailable ? 'En Stock' : 'Agotado'}
                  </span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }
};

// Iniciar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  Catalog.init();
});
