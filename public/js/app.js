/* ═══════════════════════════════════════════════════════
   app.js — Router, API client, Modal, Toast system
   ═══════════════════════════════════════════════════════ */

// ─── API CLIENT ───────────────────────────────────────────────────────────────
const API = {
  base: '/api',
  async request(method, path, body) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body && method !== 'GET') opts.body = JSON.stringify(body);
    try {
      const res = await fetch(this.base + path, opts);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
      return data;
    } catch (e) {
      throw e;
    }
  },
  get(path)         { return this.request('GET', path); },
  post(path, body)  { return this.request('POST', path, body); },
  put(path, body)   { return this.request('PUT', path, body); },
  delete(path)      { return this.request('DELETE', path); },
};

// ─── TOAST NOTIFICATIONS ──────────────────────────────────────────────────────
const Toast = {
  show(msg, type = 'info', duration = 3500) {
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-msg">${msg}</span>`;
    document.getElementById('toastContainer').appendChild(t);
    setTimeout(() => {
      t.classList.add('removing');
      t.addEventListener('animationend', () => t.remove());
    }, duration);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg)   { this.show(msg, 'error', 5000); },
  warning(msg) { this.show(msg, 'warning'); },
  info(msg)    { this.show(msg, 'info'); },
};

// ─── MODAL SYSTEM ─────────────────────────────────────────────────────────────
const Modal = {
  overlay: null, modal: null, title: null, body: null, footer: null,
  init() {
    this.overlay = document.getElementById('modalOverlay');
    this.modal   = document.getElementById('modal');
    this.title   = document.getElementById('modalTitle');
    this.body    = document.getElementById('modalBody');
    this.footer  = document.getElementById('modalFooter');
    document.getElementById('modalClose').onclick = () => this.close();
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });
  },
  open(title, bodyHTML, footerHTML = '', large = false) {
    this.title.textContent = title;
    this.body.innerHTML = bodyHTML;
    this.footer.innerHTML = footerHTML;
    this.modal.className = large ? 'modal modal-lg' : 'modal';
    this.overlay.classList.add('open');
    const firstInput = this.body.querySelector('input, select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);
  },
  close() {
    this.overlay.classList.remove('open');
    this.body.innerHTML = '';
    this.footer.innerHTML = '';
  },
};

// ─── CONFIRM DIALOG ───────────────────────────────────────────────────────────
function confirmDialog(msg, onConfirm) {
  Modal.open(
    '⚠️ Confirmar acción',
    `<p style="font-size:14px;color:var(--text-muted)">${msg}</p>`,
    `<button class="btn btn-secondary" id="cfNo">Cancelar</button>
     <button class="btn btn-danger" id="cfYes">Confirmar</button>`
  );
  document.getElementById('cfNo').onclick  = () => Modal.close();
  document.getElementById('cfYes').onclick = () => { Modal.close(); onConfirm(); };
}

// ─── HELPER UTILS ─────────────────────────────────────────────────────────────
function formatCurrency(n) {
  const formatted = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  return `${formatted} Bs.`;
}

function formatDate(s) {
  if (!s) return '—';
  return new Date(s).toLocaleDateString('es-CO', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

function stockBadge(stock, min = 0) {
  if (stock === 0) return `<span class="badge badge-danger">Sin stock</span>`;
  if (min > 0 && stock <= min) return `<span class="badge badge-warning">Stock bajo</span>`;
  return `<span class="badge badge-success">En stock</span>`;
}

function stockClass(stock, min = 0) {
  if (stock === 0) return 'none';
  if (min > 0 && stock <= min) return 'low';
  return 'ok';
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function animateNumber(el, target, prefix = '', suffix = '') {
  const duration = 800, start = 0, startTime = performance.now();
  const tick = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = prefix + Math.round(start + (target - start) * ease).toLocaleString('es') + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ─── ROUTER ───────────────────────────────────────────────────────────────────
const PAGES = {
  dashboard:    { title: 'Dashboard',              render: () => window.DashboardPage?.render() },
  busqueda:     { title: 'Búsqueda de Productos',  render: () => window.BusquedaPage?.render() },
  productos:    { title: 'Productos',              render: () => window.ProductosPage?.render() },
  aplicaciones: { title: 'Compatibilidad de Piezas', render: () => window.AplicacionesPage?.render() },
  movimientos:  { title: 'Movimientos de Stock',   render: () => window.MovimientosPage?.render() },
  alertas:      { title: 'Alertas de Stock',       render: () => window.AlertasPage?.render() },
  importar:     { title: 'Importar desde Excel',   render: () => window.ImportarPage?.render() },
  categorias:   { title: 'Categorías',             render: () => window.CategoriasPage?.render() },
};

async function renderPage(page) {
  if (!PAGES[page]) page = 'dashboard';

  // Update active nav item
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Update header title
  document.getElementById('headerTitle').textContent = PAGES[page].title;

  // Show loading
  const content = document.getElementById('pageContent');
  content.innerHTML = `<div class="page-loading"><div class="spinner"></div><p>Cargando...</p></div>`;

  // Render page
  try {
    const pageObj = PAGES[page];
    const moduleName = page.charAt(0).toUpperCase() + page.slice(1);
    const pageModule = window[moduleName + 'Page'];
    
    if (!pageModule) throw new Error(`Módulo "${page}" no cargado`);

    await pageModule.render();
  } catch(e) {
    console.error('Render error:', e);
    content.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚙️</div><h3>Error al cargar módulo</h3><p>${e.message}</p></div>`;
  }
}

// Global function to trigger navigation via Hash
window.navigate = (page) => {
  window.location.hash = page;
};

// ─── GLOBAL SEARCH ────────────────────────────────────────────────────────────
let searchTimeout;
function initGlobalSearch() {
  const input   = document.getElementById('globalSearch');
  const results = document.getElementById('globalSearchResults');
  if (!input || !results) return;

  input.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    const q = input.value.trim();
    if (!q || q.length < 2) { results.classList.remove('open'); return; }
    searchTimeout = setTimeout(async () => {
      try {
        const data = await API.get(`/productos?q=${encodeURIComponent(q)}&limit=8`);
        if (!data.data.length) {
          results.innerHTML = `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:13px">Sin resultados</div>`;
        } else {
          results.innerHTML = data.data.map(p => {
            const cls = stockClass(p.stock, p.stock_minimo);
            return `<div class="search-result-item" onclick="window.navigate('productos'); setTimeout(() => window.ProductosPage?.openEdit('${escHtml(p.sku)}'), 200)">
              <div><div class="sri-sku">${escHtml(p.sku)}</div><div class="sri-name">${escHtml(p.nombre)}</div></div>
              <div class="sri-stock ${cls}">${p.stock} uds</div>
            </div>`;
          }).join('');
        }
        results.classList.add('open');
      } catch(e) {}
    }, 300);
  });

  document.addEventListener('click', e => {
    if (!input.contains(e.target) && !results.contains(e.target)) {
      results.classList.remove('open');
    }
  });
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  try {
    Modal.init();
    initGlobalSearch();

    // Visual differentiation for V2
    const logoIcon = document.querySelector('.logo-icon');
    if (logoIcon) logoIcon.textContent = '🛡️';
    const logoName = document.querySelector('.logo-name');
    if (logoName) logoName.textContent = 'Moto-Inventario';

    const menuToggle = document.getElementById('menuToggle');
    if (menuToggle) {
      menuToggle.onclick = () => {
        document.getElementById('sidebar').classList.toggle('open');
      };
    }

    // Routing
    window.addEventListener('hashchange', () => {
      const page = window.location.hash.replace('#', '') || 'dashboard';
      renderPage(page);
    });

    // Nuevo Producto
    const btnNuevo = document.getElementById('btnNuevoProducto');
    if (btnNuevo) {
      btnNuevo.onclick = () => {
        window.navigate('productos');
        setTimeout(() => window.ProductosPage?.openCreate(), 400);
      };
    }

    // Carga inicial
    const currentHash = window.location.hash.replace('#', '') || 'dashboard';
    await renderPage(currentHash);

    // Sidebar close on mobile nav
    document.querySelectorAll('.nav-item').forEach(el => {
      el.addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('open');
      });
    });

    await refreshAlertBadge();
  } catch (err) {
    console.error('INIT ERROR:', err);
    const content = document.getElementById('pageContent');
    if (content) {
      content.innerHTML = `<div class="empty-state"><h3>Error de inicio</h3><p>${err.message}</p></div>`;
    }
  }
});

async function refreshAlertBadge() {
  try {
    const data = await API.get('/dashboard');
    const count = data.sinStock + data.stockBajo;
    const badge = document.getElementById('badge-alertas');
    if (count > 0) {
      badge.textContent = count;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  } catch(_) {}
}

// Expose globals
window.API = API;
window.Toast = Toast;
window.Modal = Modal;
window.confirmDialog = confirmDialog;
window.formatCurrency = formatCurrency;
window.formatDate = formatDate;
window.stockBadge = stockBadge;
window.stockClass = stockClass;
window.escHtml = escHtml;
window.animateNumber = animateNumber;
window.refreshAlertBadge = refreshAlertBadge;
