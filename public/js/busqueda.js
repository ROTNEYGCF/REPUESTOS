/* ═══════════════════════════════════════════════════════
   busqueda.js — Nueva interfaz minimalista con pasos
   ═══════════════════════════════════════════════════════ */

window.BusquedaPage = {
  filters: { subcategoria: '', marca_moto: '', modelo: '', anio: '' },
  options: { subcategorias: [], marcas: [], modelos: [], anios: [] },
  order: ['marca_moto', 'modelo', 'anio', 'subcategoria'],
  
  async render() {
    const content = document.getElementById('pageContent');
    content.innerHTML = `
      <div class="page-header">
        <h1>🔍 Búsqueda Especializada</h1>
      </div>

      <div class="minimalist-search-container">
        <div style="display: flex; justify-content: flex-end; margin-bottom: -20px;">
           <button class="vaciar-btn" onclick="window.BusquedaPage.resetAll()">
             <span style="font-size: 20px;">🗑️</span> VACIAR
           </button>
        </div>
        ${this.renderStep('marca_moto', '1. ¿Para qué marca?', 'Ej: Honda, Yamaha...')}
        ${this.renderStep('modelo', '2. Elige el modelo de la moto', '')}
        ${this.renderStep('anio', '3. Año (Opcional)', 'Omitir si no lo sabes...') }
        ${this.renderStep('subcategoria', '4. ¿Qué pieza buscas?', 'Ej: Juego de Empaques...')}
      </div>

      <div class="results-container">
        <div class="section-title">Resultados de búsqueda <span id="results-count"></span></div>
        <div id="search-results-list" class="catalog-grid">
           <div class="empty-state">Selecciona los criterios arriba para buscar</div>
        </div>
      </div>
    `;

    this.initHandlers();
    await this.loadInitialOptions();
    this.refreshStepsUI();
    
    // Auto-search if filters already exist (persistence)
    if (Object.values(this.filters).some(v => v)) {
      this.executeSearch();
      // If brand is selected but no model, show the grid immediately
      if (this.filters.marca_moto && !this.filters.modelo) {
        this.onInput('modelo', '');
      }
    }
  },

  renderStep(id, label, placeholder) {
    const isModelo = id === 'modelo';
    if (isModelo) {
      return `
        <div class="search-step" id="step-${id}">
          <div class="step-label" id="lbl-${id}" style="font-size:16px; color:var(--accent); font-weight:800; margin-bottom:10px">${label}</div>
          <div id="selected-model-container" style="display:none; margin-bottom:10px"></div>
          <div class="step-suggestions" id="sug-${id}"></div>
          <div id="sel-${id}" style="display:none"></div>
        </div>
      `;
    }
    return `
      <div class="search-step" id="step-${id}">
        <div class="step-label" id="lbl-${id}">${label}</div>
        <div class="step-input-wrapper">
          <input type="text" class="step-input" id="in-${id}" placeholder="${placeholder}" autocomplete="off">
          <div class="step-selection-box" id="sel-${id}" style="display:none"></div>
        </div>
        <div class="step-suggestions" id="sug-${id}"></div>
      </div>
    `;
  },

  activeIdx: -1,
  currentMatches: [],

  initHandlers() {
    const fields = ['marca_moto', 'modelo', 'anio', 'subcategoria'];
    fields.forEach(f => {
      const input = document.getElementById(`in-${f}`);
      const selBox = document.getElementById(`sel-${f}`);
      if (!input || !selBox) return; // Skip if elements are missing (e.g. Model grid)

      input.oninput = (e) => {
        this.activeIdx = -1;
        this.onInput(f, e.target.value);
      };

      input.onkeydown = (e) => {
        const matches = this.currentMatches.slice(0, 50); // limit for nav
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.activeIdx = Math.min(matches.length - 1, this.activeIdx + 1);
          this.highlightSuggestion(f);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.activeIdx = Math.max(0, this.activeIdx - 1);
          this.highlightSuggestion(f);
        } else if (e.key === 'Enter') {
          if (this.activeIdx >= 0 && matches[this.activeIdx]) {
            this.select(f, matches[this.activeIdx]);
          } else {
            const currentMatches = this.getMatches(f, input.value);
            if (currentMatches.length === 1) this.select(f, currentMatches[0]);
            else if (input.value) this.select(f, input.value);
          }
        }
      };

      selBox.onclick = () => this.deselect(f);
    });
  },

  onInput(field, val) {
    this.renderSuggestions(field, val);
  },

  highlightSuggestion(field) {
    const items = document.querySelectorAll(`#sug-${field} .suggestion-item, #sug-${field} .model-btn`);
    items.forEach((item, idx) => {
      if (idx === this.activeIdx) {
        item.classList.add('active');
        item.scrollIntoView({ block: 'nearest' });
      } else {
        item.classList.remove('active');
      }
    });
  },

  select(field, val) {
    if (field === 'marca_moto' && this.filters.marca_moto !== val) {
      this.filters.modelo = '';
      this.filters.anio = '';
    }
    if (field === 'modelo' && this.filters.modelo !== val) {
      this.filters.anio = '';
    }
    
    this.filters[field] = val;
    this.refreshStepsUI();
    this.debounceSearch();
    
    const nextIdx = this.order.indexOf(field) + 1;
    if (nextIdx < this.order.length) {
       const next = this.order[nextIdx];
       if (next === 'subcategoria' || !this.filters[next]) {
         setTimeout(() => {
           const nextIn = document.getElementById(`in-${next}`);
           if (next !== 'modelo' && nextIn) nextIn.focus();
           // Auto-trigger suggestions for EVERYTHING (except if brand was chosen, trigger model)
           if (next === 'modelo') this.onInput('modelo', '');
         }, 100);
       }
    }
    
    if (field === 'marca_moto') this.updateModeloOptions();
  },

  deselect(field) {
    this.filters[field] = '';
    this.refreshStepsUI();
    this.debounceSearch();
    setTimeout(() => {
      const input = document.getElementById(`in-${field}`);
      if (input) input.focus();
      if (field === 'modelo') this.onInput('modelo', '');
    }, 100);
  },

  refreshStepsUI() {
    const fields = ['marca_moto', 'modelo', 'anio', 'subcategoria'];
    fields.forEach(f => {
      const val = this.filters[f];
      const isModelo = f === 'modelo';
      
      if (isModelo) {
        const container = document.getElementById('selected-model-container');
        const sug = document.getElementById('sug-' + f);
        const label = document.getElementById('lbl-' + f);
        if (val) {
          container.style.display = 'block';
          container.innerHTML = `<div class="step-selection-box active" style="display:block; width:100%" onclick="BusquedaPage.deselect('modelo')">${val}</div>`;
          sug.innerHTML = '';
          label.style.display = 'none';
        } else {
          container.style.display = 'none';
          label.style.display = 'block';
          // Sug will be re-rendered by onInput trigger if needed
        }
        return;
      }

      const input = document.getElementById(`in-${f}`);
      const selBox = document.getElementById(`sel-${f}`);
      const label  = document.getElementById(`lbl-${f}`);
      const sug    = document.getElementById(`sug-${f}`);

      if (val) {
        input.style.display = 'none';
        label.style.display = 'none';
        selBox.style.display = 'block';
        selBox.textContent = val;
        sug.innerHTML = '';
      } else {
        input.style.display = 'block';
        label.style.display = 'block';
        selBox.style.display = 'none';
        input.value = '';
      }
    });

    // Only show the first empty input or subsequent ones
    let foundEmpty = false;
    fields.forEach(f => {
       const step = document.getElementById(`step-${f}`);
       if (!step) return;
       if (this.filters[f]) {
         step.classList.add('completed');
         step.classList.remove('active');
       } else if (!foundEmpty) {
         step.classList.add('active');
         step.classList.remove('completed');
         // If field is anio, we DON'T mark it as "foundEmpty" to allow Piece to also be active
         if (f !== 'anio') foundEmpty = true;
       } else {
         // This runs for fields after the first empty one
         // If the previous was anio, this could still be active
         const prevField = fields[fields.indexOf(f) - 1];
         if (prevField === 'anio') {
           step.classList.add('active');
           step.classList.remove('completed');
           foundEmpty = true; // Now we block the next ones
         } else {
           step.classList.remove('active', 'completed');
         }
       }
    });
  },

  resetAll() {
    this.filters = { subcategoria: '', marca_moto: '', modelo: '', anio: '' };
    this.refreshStepsUI();
    this.debounceSearch();
    setTimeout(() => {
      const first = document.getElementById('in-marca_moto');
      if (first) {
        first.focus();
        // Removed initial suggestions on focus as per user request
      }
    }, 100);
  },

  getMatches(field, val) {
    const term = (val || '').toLowerCase();
    let source = [];
    if (field === 'subcategoria') source = this.options.subcategorias;
    else if (field === 'marca_moto') source = this.options.marcas;
    else if (field === 'modelo') {
      const marca = (this.filters.marca_moto || '').toUpperCase();
      source = (this.options.allModelos || [])
        .filter(m => !marca || (m.marca || '').toUpperCase() === marca)
        .map(m => m.modelo);
    } 
    else if (field === 'anio') source = this.options.anios;
    
    return [...new Set(source || [])].filter(i => String(i).toLowerCase().includes(term));
  },

  renderSuggestions(field, val) {
    const listEl = document.getElementById(`sug-${field}`);
    const matches = this.getMatches(field, val);
    this.currentMatches = matches;
    
    // Si no hay texto, no mostramos sugerencias excepto si es modelo y ya tenemos marca
    const isModeloEmpty = (field === 'modelo' && !val && this.filters.marca_moto);
    
    if (matches.length === 0 || (!val && !isModeloEmpty)) {
      listEl.innerHTML = (val && matches.length === 0) ? '<div class="no-suggestions">Sin coincidencias</div>' : '';
      return;
    }

    if (field === 'modelo') {
      // Grid de botones para modelos
      listEl.innerHTML = `
        <div class="model-grid">
          ${matches.slice(0, 50).map((m, idx) => `
            <div class="model-btn ${idx === this.activeIdx ? 'active' : ''}" 
                 onclick="window.BusquedaPage.select('modelo', '${escHtml(m).replace(/'/g, "\\'")}')">
              ${escHtml(m)}
            </div>
          `).join('')}
        </div>
      `;
    } else {
      // Lista normal para otros campos
      listEl.innerHTML = matches.slice(0, 15).map((m, idx) => `
        <div class="suggestion-item ${idx === this.activeIdx ? 'active' : ''}" 
             onclick="window.BusquedaPage.select('${field}', '${escHtml(m).replace(/'/g, "\\'")}')">
          ${escHtml(m)}
        </div>
      `).join('');
    }
  },

  async loadInitialOptions() {
    try {
      const cats = await API.get('/categorias/grouped');
      this.options.subcategorias = Object.values(cats).flat();
      const appsInfo = await API.get('/aplicaciones/options');
      this.options.marcas = appsInfo.marcas;
      this.options.anios = appsInfo.anios;
      this.options.allModelos = appsInfo.modelos;
    } catch (e) { console.error(e); }
  },

  updateModeloOptions() { /* Handled in getMatches */ },

  searchTimer: null,
  debounceSearch() {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.executeSearch(), 500);
  },

  async executeSearch() {
    const list = document.getElementById('search-results-list');
    const hasAny = Object.values(this.filters).some(v => v);
    if (!hasAny) {
      list.innerHTML = `<div class="empty-state">Selecciona criterios para ver resultados</div>`;
      return;
    }

    list.innerHTML = `<div class="page-loading"><div class="spinner"></div></div>`;
    try {
      const params = new URLSearchParams(this.filters);
      const data = await API.get(`/productos/advanced-search?${params}`);
      
      const countEl = document.getElementById('results-count');
      if (countEl) countEl.textContent = `(${data.length})`;

      if (!data.length) {
        list.innerHTML = `<div class="empty-state">3<h3>Sin resultados</h3><p>Verifica si la pieza es Universal.</p></div>`;
        return;
      }

      list.innerHTML = data.map(p => {
        const cls = stockClass(p.stock, p.stock_minimo);
        return `
          <div class="product-card" onclick="window.BusquedaPage.openProductDetails('${escHtml(p.sku)}')">
            <div class="product-sku">${escHtml(p.sku)}</div>
            <div class="product-name">${escHtml(p.nombre)}</div>
            <div class="product-meta">
              Marca: <strong>${escHtml(p.marca_repuesto)}</strong><br>
              Stock: <span class="stock-dot ${cls}"></span> ${p.stock}
            </div>
            <div class="product-footer">
              <div class="product-price">${formatCurrency(p.precio)}</div>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      list.innerHTML = `<div class="empty-state" style="color:var(--danger)">Error: ${e.message}</div>`;
    }
  },

  async openProductDetails(sku) {
    Modal.open('Consultando producto...', '<div class="page-loading"><div class="spinner"></div></div>');
    try {
      const p = await API.get('/productos/' + sku);
      const content = `
        <div class="product-details-view">
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:20px; margin-bottom:25px; background:var(--surface2); padding:20px; border-radius:var(--radius-lg); border:1px solid var(--border)">
            <div>
              <div class="detail-label">CÓDIGO SKU</div>
              <div class="detail-value accent" style="font-family:monospace; font-size:18px">${escHtml(p.sku)}</div>
            </div>
            <div>
              <div class="detail-label">MARCA</div>
              <div class="detail-value">${escHtml(p.marca_repuesto) || '—'}</div>
            </div>
            <div>
              <div class="detail-label">PRECIO</div>
              <div class="detail-value accent" style="font-size:24px; font-weight:900">${formatCurrency(p.precio)}</div>
            </div>
          </div>

          <div class="section-title">COMPATIBLE CON</div>
          <div class="compatibility-list" style="max-height:350px; overflow-y:auto; border:1px solid var(--border); border-radius:var(--radius); background:var(--surface2)">
            ${p.aplicaciones && p.aplicaciones.length ? p.aplicaciones.map(a => `
              <div class="compatibility-card" style="padding:15px; border-bottom:1px solid var(--border); display:grid; grid-template-columns: 80px 1fr; gap:5px; align-items: baseline">
                <div class="detail-label">Marca:</div><div class="detail-value">${escHtml(a.marca_moto)}</div>
                <div class="detail-label">Modelo:</div><div class="detail-value">${escHtml(a.modelo)}</div>
                <div class="detail-label">Año:</div><div class="detail-value">${escHtml(a.anio) || 'Todos'}</div>
              </div>
            `).join('') : '<div style="text-align:center; padding:30px; color:var(--text-muted)">Sin aplicaciones registradas</div>'}
          </div>
        </div>
      `;
      Modal.open(p.nombre, content, '<button class="btn btn-secondary" onclick="Modal.close()">Cerrar</button>', true);
    } catch (e) {
      Modal.open('Error', `<div class="empty-state" style="color:var(--danger)">${e.message}</div>`);
    }
  }
};
