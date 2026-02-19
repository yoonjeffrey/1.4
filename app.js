/* ============================================
   LIBRO - PWA de Revisión por Pares Académica
   Segundo Incremento: Gestor de Flujo de Artículos
   
   Capas implementadas:
   - UI:           RoleSelector, StatusDashboard
   - Lógica:       StateCalculator, ArticleManager
   - Persistencia: ArticleStorage (CRUD completo)
   ============================================ */

// ==============================================
// CAPA DE PERSISTENCIA - ArticleStorage (CRUD)
// ==============================================
const ArticleStorage = (() => {
  const STORAGE_KEY = 'libro_articles';

  // Datos de demostración precargados (seed data)
  const DEMO_DATA = [
    {
      id: 'ART-001',
      title: 'Optimización de algoritmos de ordenamiento en GPU',
      author: 'Carlos Méndez',
      area: 'Ciencias de la Computación',
      status: 'revisado',
      reviewer: 'Dra. Elena Ríos',
      submittedDate: '2026-01-15',
      assignedDate: '2026-01-17',
      dueDate: '2026-02-07',
      completedDate: '2026-02-03'
    },
    {
      id: 'ART-002',
      title: 'Machine Learning aplicado a detección de fraude bancario',
      author: 'Ana López García',
      area: 'Inteligencia Artificial',
      status: 'en-revision',
      reviewer: 'Dr. Marco Fuentes',
      submittedDate: '2026-01-22',
      assignedDate: '2026-01-24',
      dueDate: '2026-02-14',
      completedDate: null
    },
    {
      id: 'ART-003',
      title: 'Redes neuronales para predicción de terremotos',
      author: 'Roberto Sánchez',
      area: 'Geociencias',
      status: 'asignado',
      reviewer: 'Dra. Elena Ríos',
      submittedDate: '2026-01-28',
      assignedDate: '2026-02-01',
      dueDate: '2026-02-22',
      completedDate: null
    },
    {
      id: 'ART-004',
      title: 'Protocolos de seguridad en IoT industrial',
      author: 'Carlos Méndez',
      area: 'Ciberseguridad',
      status: 'enviado',
      reviewer: null,
      submittedDate: '2026-02-05',
      assignedDate: null,
      dueDate: null,
      completedDate: null
    },
    {
      id: 'ART-005',
      title: 'Análisis de sentimiento en redes sociales con NLP',
      author: 'Lucía Fernández',
      area: 'Procesamiento de Lenguaje Natural',
      status: 'en-revision',
      reviewer: 'Dr. Javier Herrera',
      submittedDate: '2026-01-10',
      assignedDate: '2026-01-12',
      dueDate: '2026-02-02', // overdue!
      completedDate: null
    }
  ];

  // --- Funciones internas de acceso a localStorage ---

  /**
   * Lee y deserializa los artículos desde localStorage.
   * @returns {Array|null} Array de artículos o null si no existe.
   */
  function _loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (err) {
      console.error('[ArticleStorage] Error al leer localStorage:', err);
      return null;
    }
  }

  /**
   * Serializa y guarda el array de artículos en localStorage.
   * @param {Array} articles - Array de artículos a persistir.
   * @returns {{success: boolean, error?: string}}
   */
  function _persistToStorage(articles) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
      return { success: true };
    } catch (err) {
      const errorMsg = err.name === 'QuotaExceededError'
        ? 'Almacenamiento lleno. No se pueden guardar más datos.'
        : `Error al guardar: ${err.message}`;
      console.error('[ArticleStorage]', errorMsg);
      return { success: false, error: errorMsg };
    }
  }

  /**
   * Valida que un artículo tenga los campos requeridos.
   * @param {Object} article - Artículo a validar.
   * @returns {{valid: boolean, errors: string[]}}
   */
  function _validateArticle(article) {
    const errors = [];
    if (!article.title || typeof article.title !== 'string' || article.title.trim().length < 3) {
      errors.push('El título es obligatorio y debe tener mínimo 3 caracteres.');
    }
    if (!article.author || typeof article.author !== 'string' || article.author.trim().length === 0) {
      errors.push('El autor es obligatorio.');
    }
    if (!article.area || typeof article.area !== 'string' || article.area.trim().length === 0) {
      errors.push('El área temática es obligatoria.');
    }
    return { valid: errors.length === 0, errors };
  }

  // --- Métodos públicos ---

  /**
   * Inicializa el almacenamiento. Si no existen datos,
   * carga los datos de demostración (seed data).
   */
  function init() {
    const existing = _loadFromStorage();
    if (!existing) {
      _persistToStorage(DEMO_DATA);
      console.log('[ArticleStorage] Datos de demostración cargados:', DEMO_DATA.length, 'artículos.');
    } else {
      console.log('[ArticleStorage] Datos existentes cargados:', existing.length, 'artículos.');
    }
  }

  /**
   * Genera un ID secuencial único con formato ART-XXX.
   * Busca el ID más alto existente e incrementa en 1.
   * @returns {string} ID generado (ej. "ART-006").
   */
  function generateId() {
    const articles = findAll();
    let maxNum = 0;
    articles.forEach(a => {
      const match = a.id.match(/^ART-(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    const nextNum = maxNum + 1;
    return `ART-${String(nextNum).padStart(3, '0')}`;
  }

  /**
   * Retorna todos los artículos almacenados.
   * @returns {Array} Array de artículos (vacío si no hay datos).
   */
  function findAll() {
    return _loadFromStorage() || [];
  }

  /**
   * Busca un artículo por su ID.
   * @param {string} id - ID del artículo (ej. "ART-001").
   * @returns {Object|null} Artículo encontrado o null.
   */
  function findById(id) {
    return findAll().find(a => a.id === id) || null;
  }

  /**
   * Filtra artículos por estado.
   * @param {string} status - Estado a filtrar (ej. "enviado", "asignado").
   * @returns {Array} Artículos que coinciden con el estado.
   */
  function findByStatus(status) {
    return findAll().filter(a => a.status === status);
  }

  /**
   * Filtra artículos por nombre del revisor asignado.
   * @param {string} reviewerName - Nombre del revisor.
   * @returns {Array} Artículos asignados al revisor.
   */
  function findByReviewer(reviewerName) {
    return findAll().filter(a => a.reviewer === reviewerName);
  }

  /**
   * Filtra artículos por nombre del autor.
   * @param {string} authorName - Nombre del autor.
   * @returns {Array} Artículos del autor.
   */
  function findByAuthor(authorName) {
    return findAll().filter(a => a.author === authorName);
  }

  /**
   * Crea y persiste un nuevo artículo.
   * Genera ID automático, establece estado "enviado" y fecha de envío.
   * @param {Object} articleData - Datos del artículo {title, author, area}.
   * @returns {{success: boolean, article?: Object, error?: string}}
   */
  function save(articleData) {
    // Validar datos de entrada
    const validation = _validateArticle(articleData);
    if (!validation.valid) {
      console.warn('[ArticleStorage] Validación fallida:', validation.errors);
      return { success: false, error: validation.errors.join(' ') };
    }

    const articles = findAll();
    const newArticle = {
      id: generateId(),
      title: articleData.title.trim(),
      author: articleData.author.trim(),
      area: articleData.area.trim(),
      status: 'enviado',
      reviewer: null,
      submittedDate: new Date().toISOString().split('T')[0],
      assignedDate: null,
      dueDate: null,
      completedDate: null
    };

    articles.push(newArticle);
    const result = _persistToStorage(articles);

    if (result.success) {
      console.log('[ArticleStorage] Artículo creado:', newArticle.id, '-', newArticle.title);
      return { success: true, article: newArticle };
    }
    return { success: false, error: result.error };
  }

  /**
   * Actualiza campos específicos de un artículo existente.
   * @param {string} id - ID del artículo a actualizar.
   * @param {Object} changes - Campos a modificar (ej. {status, reviewer, dueDate}).
   * @returns {{success: boolean, article?: Object, error?: string}}
   */
  function update(id, changes) {
    const articles = findAll();
    const index = articles.findIndex(a => a.id === id);

    if (index === -1) {
      console.warn('[ArticleStorage] Artículo no encontrado:', id);
      return { success: false, error: `Artículo ${id} no encontrado.` };
    }

    // Aplicar cambios (solo campos permitidos)
    const allowedFields = ['title', 'author', 'area', 'status', 'reviewer',
                           'submittedDate', 'assignedDate', 'dueDate', 'completedDate'];
    const updatedArticle = { ...articles[index] };

    Object.keys(changes).forEach(key => {
      if (allowedFields.includes(key)) {
        updatedArticle[key] = changes[key];
      } else {
        console.warn('[ArticleStorage] Campo no permitido ignorado:', key);
      }
    });

    articles[index] = updatedArticle;
    const result = _persistToStorage(articles);

    if (result.success) {
      console.log('[ArticleStorage] Artículo actualizado:', id, changes);
      return { success: true, article: updatedArticle };
    }
    return { success: false, error: result.error };
  }

  /**
   * Elimina un artículo por su ID.
   * @param {string} id - ID del artículo a eliminar.
   * @returns {{success: boolean, error?: string}}
   */
  function remove(id) {
    const articles = findAll();
    const index = articles.findIndex(a => a.id === id);

    if (index === -1) {
      console.warn('[ArticleStorage] Artículo no encontrado para eliminar:', id);
      return { success: false, error: `Artículo ${id} no encontrado.` };
    }

    const removed = articles.splice(index, 1)[0];
    const result = _persistToStorage(articles);

    if (result.success) {
      console.log('[ArticleStorage] Artículo eliminado:', removed.id, '-', removed.title);
      return { success: true };
    }
    return { success: false, error: result.error };
  }

  /**
   * Elimina todos los artículos y recarga los datos de demostración.
   * Útil para pruebas y depuración.
   * @returns {{success: boolean}}
   */
  function resetToDemo() {
    const result = _persistToStorage(DEMO_DATA);
    if (result.success) {
      console.log('[ArticleStorage] Datos reiniciados a demostración.');
    }
    return result;
  }

  return {
    init, generateId,
    findAll, findById, findByStatus, findByReviewer, findByAuthor,
    save, update, remove, resetToDemo
  };
})();


// ==============================================
// CAPA DE LÓGICA - StateCalculator
// ==============================================
const StateCalculator = (() => {
  const STATUS_ORDER = ['enviado', 'asignado', 'en-revision', 'revisado', 'decision'];
  const STATUS_LABELS = {
    'enviado': 'Enviado',
    'asignado': 'Asignado',
    'en-revision': 'En Revisión',
    'revisado': 'Revisado',
    'decision': 'Decisión Final'
  };

  function getEditorStats(articles) {
    const today = new Date().toISOString().split('T')[0];
    const total = articles.length;
    const pending = articles.filter(a => a.status === 'enviado').length;
    const inReview = articles.filter(a => a.status === 'en-revision' || a.status === 'asignado').length;
    const completed = articles.filter(a => a.status === 'revisado' || a.status === 'decision').length;
    const overdue = articles.filter(a =>
      a.dueDate && a.dueDate < today && a.status !== 'revisado' && a.status !== 'decision'
    ).length;

    return { total, pending, inReview, completed, overdue };
  }

  function getReviewerStats(articles, reviewerName) {
    const myArticles = articles.filter(a => a.reviewer === reviewerName);
    const today = new Date().toISOString().split('T')[0];
    const pendingReview = myArticles.filter(a => a.status === 'asignado' || a.status === 'en-revision').length;
    const completed = myArticles.filter(a => a.status === 'revisado').length;
    const overdue = myArticles.filter(a =>
      a.dueDate && a.dueDate < today && a.status !== 'revisado' && a.status !== 'decision'
    ).length;

    return { total: myArticles.length, pendingReview, completed, overdue };
  }

  function getAuthorStats(articles, authorName) {
    const myArticles = articles.filter(a => a.author === authorName);
    const total = myArticles.length;
    const inProgress = myArticles.filter(a => a.status !== 'revisado' && a.status !== 'decision').length;
    const completed = myArticles.filter(a => a.status === 'revisado' || a.status === 'decision').length;

    return { total, inProgress, completed };
  }

  function getProgressPercent(status) {
    const idx = STATUS_ORDER.indexOf(status);
    if (idx === -1) return 0;
    return Math.round(((idx + 1) / STATUS_ORDER.length) * 100);
  }

  function getProgressClass(status) {
    const pct = getProgressPercent(status);
    if (pct <= 20) return 'p20';
    if (pct <= 40) return 'p40';
    if (pct <= 60) return 'p60';
    if (pct <= 80) return 'p80';
    return 'p100';
  }

  function getTrafficLight(article) {
    const today = new Date().toISOString().split('T')[0];
    if (article.status === 'revisado' || article.status === 'decision') return { emoji: '🟢', label: 'Completado' };
    if (!article.dueDate) return { emoji: '⚪', label: 'Sin fecha' };

    const daysLeft = Math.ceil((new Date(article.dueDate) - new Date(today)) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return { emoji: '🔴', label: `${Math.abs(daysLeft)}d atrasado` };
    if (daysLeft <= 5) return { emoji: '🟡', label: `${daysLeft}d restantes` };
    return { emoji: '🟢', label: `${daysLeft}d restantes` };
  }

  function getStatusLabel(status) {
    return STATUS_LABELS[status] || status;
  }

  return { getEditorStats, getReviewerStats, getAuthorStats, getProgressPercent, getProgressClass, getTrafficLight, getStatusLabel };
})();


// ==============================================
// CAPA DE UI - RoleSelector + StatusDashboard
// ==============================================
const App = (() => {
  let currentRole = null;

  // DOM refs
  const roleScreen = document.getElementById('role-screen');
  const dashboardScreen = document.getElementById('dashboard-screen');
  const roleBtns = document.querySelectorAll('.role-btn');
  const changeRoleBtn = document.getElementById('change-role-btn');
  const roleBadge = document.getElementById('role-badge');
  const connStatus = document.getElementById('connection-status');
  const statsRow = document.getElementById('stats-row');
  const tableTitle = document.getElementById('table-title');
  const tableHeader = document.getElementById('table-header');
  const tableBody = document.getElementById('table-body');
  const emptyMsg = document.getElementById('empty-msg');

  function init() {
    ArticleStorage.init();
    _bindEvents();
    _updateConnectivity();

    // Restore previous role if any
    const savedRole = localStorage.getItem('libro_role');
    if (savedRole) {
      _selectRole(savedRole);
    }
  }

  function _bindEvents() {
    roleBtns.forEach(btn => {
      btn.addEventListener('click', () => _selectRole(btn.dataset.role));
    });
    changeRoleBtn.addEventListener('click', _goToRoleScreen);

    window.addEventListener('online', _updateConnectivity);
    window.addEventListener('offline', _updateConnectivity);
  }

  function _selectRole(role) {
    currentRole = role;
    localStorage.setItem('libro_role', role);
    _showDashboard();
  }

  function _goToRoleScreen() {
    currentRole = null;
    localStorage.removeItem('libro_role');
    roleScreen.classList.add('active');
    dashboardScreen.classList.remove('active');
  }

  function _showDashboard() {
    roleScreen.classList.remove('active');
    dashboardScreen.classList.add('active');

    // Update badge
    const roleNames = { editor: 'Editor', reviewer: 'Revisor', author: 'Autor' };
    roleBadge.textContent = roleNames[currentRole];
    roleBadge.className = `badge badge-${currentRole}`;

    _renderDashboard();
  }

  function _renderDashboard() {
    const articles = ArticleStorage.findAll();

    switch (currentRole) {
      case 'editor':  _renderEditorDashboard(articles); break;
      case 'reviewer': _renderReviewerDashboard(articles); break;
      case 'author':  _renderAuthorDashboard(articles); break;
    }
  }

  // -------- EDITOR DASHBOARD --------
  function _renderEditorDashboard(articles) {
    const stats = StateCalculator.getEditorStats(articles);

    statsRow.innerHTML = `
      <div class="stat-card blue">
        <div class="stat-label">Total Artículos</div>
        <div class="stat-value">${stats.total}</div>
      </div>
      <div class="stat-card yellow">
        <div class="stat-label">Pendientes Asignación</div>
        <div class="stat-value">${stats.pending}</div>
        <div class="stat-detail">Requieren asignar revisor</div>
      </div>
      <div class="stat-card blue">
        <div class="stat-label">En Revisión</div>
        <div class="stat-value">${stats.inReview}</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Completados</div>
        <div class="stat-value">${stats.completed}</div>
      </div>
      ${stats.overdue > 0 ? `
      <div class="stat-card red">
        <div class="stat-label">⚠️ Atrasados</div>
        <div class="stat-value">${stats.overdue}</div>
        <div class="stat-detail">Requieren atención</div>
      </div>` : ''}
    `;

    tableTitle.textContent = 'Panel de Control - Todos los Artículos';
    tableHeader.innerHTML = `
      <th>ID</th><th>Título</th><th>Autor</th><th>Revisor</th><th>Estado</th><th>Semáforo</th>
    `;

    if (articles.length === 0) {
      tableBody.innerHTML = '';
      emptyMsg.style.display = 'block';
      return;
    }
    emptyMsg.style.display = 'none';

    tableBody.innerHTML = articles.map(a => {
      const light = StateCalculator.getTrafficLight(a);
      return `<tr>
        <td><strong>${a.id}</strong></td>
        <td>${a.title}</td>
        <td>${a.author}</td>
        <td>${a.reviewer || '<em style="color:#999">Sin asignar</em>'}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td><span class="traffic-light" title="${light.label}">${light.emoji}</span> ${light.label}</td>
      </tr>`;
    }).join('');
  }

  // -------- REVIEWER DASHBOARD --------
  function _renderReviewerDashboard(articles) {
    const reviewerName = 'Dra. Elena Ríos'; // Simulated logged-in reviewer
    const stats = StateCalculator.getReviewerStats(articles, reviewerName);
    const myArticles = articles.filter(a => a.reviewer === reviewerName);

    statsRow.innerHTML = `
      <div class="stat-card blue">
        <div class="stat-label">Mis Asignaciones</div>
        <div class="stat-value">${stats.total}</div>
      </div>
      <div class="stat-card yellow">
        <div class="stat-label">Pendientes</div>
        <div class="stat-value">${stats.pendingReview}</div>
        <div class="stat-detail">Artículos por revisar</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Completadas</div>
        <div class="stat-value">${stats.completed}</div>
      </div>
      ${stats.overdue > 0 ? `
      <div class="stat-card red">
        <div class="stat-label">⚠️ Atrasados</div>
        <div class="stat-value">${stats.overdue}</div>
      </div>` : ''}
    `;

    tableTitle.textContent = `Mis Revisiones — ${reviewerName}`;
    tableHeader.innerHTML = `<th>ID</th><th>Título</th><th>Área</th><th>Estado</th><th>Fecha Límite</th>`;

    if (myArticles.length === 0) {
      tableBody.innerHTML = '';
      emptyMsg.style.display = 'block';
      emptyMsg.textContent = 'No tienes artículos asignados.';
      return;
    }
    emptyMsg.style.display = 'none';

    tableBody.innerHTML = myArticles.map(a => {
      const light = StateCalculator.getTrafficLight(a);
      return `<tr>
        <td><strong>${a.id}</strong></td>
        <td>${a.title}</td>
        <td>${a.area}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td>${light.emoji} ${a.dueDate || 'N/A'}</td>
      </tr>`;
    }).join('');
  }

  // -------- AUTHOR DASHBOARD --------
  function _renderAuthorDashboard(articles) {
    const authorName = 'Carlos Méndez'; // Simulated logged-in author
    const stats = StateCalculator.getAuthorStats(articles, authorName);
    const myArticles = articles.filter(a => a.author === authorName);

    statsRow.innerHTML = `
      <div class="stat-card blue">
        <div class="stat-label">Mis Artículos</div>
        <div class="stat-value">${stats.total}</div>
      </div>
      <div class="stat-card yellow">
        <div class="stat-label">En Proceso</div>
        <div class="stat-value">${stats.inProgress}</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Finalizados</div>
        <div class="stat-value">${stats.completed}</div>
      </div>
    `;

    tableTitle.textContent = `Mis Envíos — ${authorName}`;
    tableHeader.innerHTML = `<th>ID</th><th>Título</th><th>Estado</th><th>Progreso</th>`;

    if (myArticles.length === 0) {
      tableBody.innerHTML = '';
      emptyMsg.style.display = 'block';
      emptyMsg.textContent = 'No has enviado artículos todavía.';
      return;
    }
    emptyMsg.style.display = 'none';

    tableBody.innerHTML = myArticles.map(a => {
      const pClass = StateCalculator.getProgressClass(a.status);
      const pct = StateCalculator.getProgressPercent(a.status);
      return `<tr>
        <td><strong>${a.id}</strong></td>
        <td>${a.title}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td>
          <div class="progress-bar-container">
            <div class="progress-bar-fill ${pClass}"></div>
          </div>
          <small style="color:#6b7280">${pct}%</small>
        </td>
      </tr>`;
    }).join('');
  }

  // -------- CONNECTIVITY --------
  function _updateConnectivity() {
    if (navigator.onLine) {
      connStatus.textContent = '● En línea';
      connStatus.className = 'conn-badge online';
    } else {
      connStatus.textContent = '● Sin conexión';
      connStatus.className = 'conn-badge offline';
    }
  }

  return { init };
})();

// -------- BOOTSTRAP --------
document.addEventListener('DOMContentLoaded', () => {
  App.init();

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('[LIBRO] Service Worker registrado:', reg.scope))
      .catch(err => console.warn('[LIBRO] Service Worker error:', err));
  }
});
