/* ============================================
   LIBRO - PWA de Revisión por Pares Académica
   Meta 1.7: Arquitectura Offline-First
   
   Capas implementadas:
   - UI:           RoleSelector, StatusDashboard
   - Lógica:       StateCalculator
   - Persistencia: ArticleStorage (IndexedDB - Async)
   - Sincronización: SyncManager
   ============================================ */

// ==============================================
// CAPA DE PERSISTENCIA - ArticleStorage (IndexedDB)
// ==============================================
const ArticleStorage = (() => {
  const DB_NAME = 'libro_db';
  const STORE_NAME = 'articles';
  let dbPromise = null;

  // Datos de demostración precargados (seed data)
  const DEMO_DATA = [
    {
      id: 'ART-001', title: 'Optimización de algoritmos de ordenamiento en GPU', author: 'Carlos Méndez', area: 'Ciencias de la Computación',
      status: 'revisado', reviewer: 'Dra. Elena Ríos', submittedDate: '2026-01-15', assignedDate: '2026-01-17', dueDate: '2026-02-07', completedDate: '2026-02-03', updatedAt: Date.now() - 100000
    },
    {
      id: 'ART-002', title: 'Machine Learning aplicado a detección de fraude bancario', author: 'Ana López García', area: 'Inteligencia Artificial',
      status: 'en-revision', reviewer: 'Dr. Marco Fuentes', submittedDate: '2026-01-22', assignedDate: '2026-01-24', dueDate: '2026-02-14', completedDate: null, updatedAt: Date.now() - 90000
    },
    {
      id: 'ART-003', title: 'Redes neuronales para predicción de terremotos', author: 'Roberto Sánchez', area: 'Geociencias',
      status: 'asignado', reviewer: 'Dra. Elena Ríos', submittedDate: '2026-01-28', assignedDate: '2026-02-01', dueDate: '2026-02-22', completedDate: null, updatedAt: Date.now() - 80000
    },
    {
      id: 'ART-004', title: 'Protocolos de seguridad en IoT industrial', author: 'Carlos Méndez', area: 'Ciberseguridad',
      status: 'enviado', reviewer: null, submittedDate: '2026-02-05', assignedDate: null, dueDate: null, completedDate: null, updatedAt: Date.now() - 70000
    },
    {
      id: 'ART-005', title: 'Análisis de sentimiento en redes sociales con NLP', author: 'Lucía Fernández', area: 'Procesamiento de Lenguaje Natural',
      status: 'en-revision', reviewer: 'Dr. Javier Herrera', submittedDate: '2026-01-10', assignedDate: '2026-01-12', dueDate: '2026-02-02', completedDate: null, updatedAt: Date.now() - 60000
    }
  ];

  function _openDB() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
      });
    }
    return dbPromise;
  }

  async function _getStore(mode) {
    const db = await _openDB();
    return db.transaction(STORE_NAME, mode).objectStore(STORE_NAME);
  }

  function _validateArticle(article) {
    const errors = [];
    if (!article.title || typeof article.title !== 'string' || article.title.trim().length < 3) errors.push('El título es obligatorio.');
    if (!article.author || typeof article.author !== 'string' || article.author.trim().length === 0) errors.push('El autor es obligatorio.');
    if (!article.area || typeof article.area !== 'string' || article.area.trim().length === 0) errors.push('El área temática es obligatoria.');
    return { valid: errors.length === 0, errors };
  }

  async function init() {
    const articles = await findAll();
    if (articles.length === 0) {
      console.log('[ArticleStorage] BD vacía, cargando seed data...');
      const store = await _getStore('readwrite');
      DEMO_DATA.forEach(a => store.put(a));
      return new Promise((resolve) => {
        showToast('Datos de demostración cargados.', 'success'); resolve();
      });
    } else {
      console.log(`[ArticleStorage] BD lista. ${articles.length} artículos encontrados.`);
    }
  }

  async function generateId() {
    const articles = await findAll();
    let maxNum = 0;
    articles.forEach(a => {
      const match = a.id.match(/^ART-(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `ART-${String(maxNum + 1).padStart(3, '0')}`;
  }

  async function findAll() {
    const store = await _getStore('readonly');
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function findById(id) {
    const store = await _getStore('readonly');
    const request = store.get(id);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async function findByStatus(status) {
    const all = await findAll();
    return all.filter(a => a.status === status);
  }

  async function findByReviewer(reviewerName) {
    const all = await findAll();
    return all.filter(a => a.reviewer === reviewerName);
  }

  async function findByAuthor(authorName) {
    const all = await findAll();
    return all.filter(a => a.author === authorName);
  }

  async function save(articleData) {
    const validation = _validateArticle(articleData);
    if (!validation.valid) return { success: false, error: validation.errors.join(' ') };

    const newArticle = {
      id: await generateId(),
      title: articleData.title.trim(),
      author: articleData.author.trim(),
      area: articleData.area.trim(),
      status: 'enviado',
      reviewer: null,
      submittedDate: new Date().toISOString().split('T')[0],
      assignedDate: null,
      dueDate: null,
      completedDate: null,
      updatedAt: Date.now(),
      deleted: 0
    };

    const store = await _getStore('readwrite');
    const request = store.add(newArticle);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        console.log('[ArticleStorage] Creado:', newArticle.id);
        SyncManager.triggerSync(); // Auto-sync if online
        resolve({ success: true, article: newArticle });
      };
      request.onerror = () => resolve({ success: false, error: request.error.message });
    });
  }

  async function update(id, changes) {
    const article = await findById(id);
    if (!article) return { success: false, error: `Artículo ${id} no encontrado.` };

    const allowedFields = ['title', 'author', 'area', 'status', 'reviewer', 'submittedDate', 'assignedDate', 'dueDate', 'completedDate', 'deleted'];
    Object.keys(changes).forEach(key => {
      if (allowedFields.includes(key)) {
        article[key] = changes[key];
      }
    });
    article.updatedAt = Date.now(); // Mark as updated for sync resolution

    const store = await _getStore('readwrite');
    const request = store.put(article);

    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        console.log('[ArticleStorage] Actualizado:', id);
        SyncManager.triggerSync();
        resolve({ success: true, article });
      };
      request.onerror = () => resolve({ success: false, error: request.error.message });
    });
  }

  async function remove(id) {
    // Soft delete for synchronization
    return update(id, { deleted: 1 });
  }

  // Used only by SyncManager to update DB directly without modifying updatedAt
  async function _directSave(article) {
    const store = await _getStore('readwrite');
    store.put(article);
  }

  return { init, generateId, findAll, findById, findByStatus, findByReviewer, findByAuthor, save, update, remove, _directSave };
})();

// ==============================================
// SINCRONIZACIÓN - SyncManager
// ==============================================
const SyncManager = (() => {
  const API_URL = 'http://localhost:3000/api/articles';
  let isSyncing = false;

  async function sync() {
    if (!navigator.onLine) {
      console.log('[SyncManager] Offline. Sync aplazada.');
      return;
    }
    if (isSyncing) return;

    isSyncing = true;
    try {
      // Pre-check: test if the backend is reachable before doing heavy work
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2000);
      try {
        await fetch(API_URL, { method: 'HEAD', signal: controller.signal });
      } catch (e) {
        clearTimeout(timeout);
        console.log('[SyncManager] Backend no disponible, datos guardados localmente.');
        return;
      }
      clearTimeout(timeout);

      console.log('[SyncManager] Iniciando sincronizacion...');
      updateSyncStatusUI(true);

      const localArticles = await ArticleStorage.findAll();
      const pushRes = await fetch(`${API_URL}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articles: localArticles })
      });
      if (!pushRes.ok) throw new Error('Push fallido');
      const syncResult = await pushRes.json();
      console.log('[SyncManager] Push completado:', syncResult.stats);

      const pullRes = await fetch(API_URL);
      if (!pullRes.ok) throw new Error('Pull fallido');
      const serverArticles = await pullRes.json();

      for (const sa of serverArticles) {
        await ArticleStorage._directSave(sa);
      }
      console.log('[SyncManager] Pull completado. BD Sincronizada.');
      showToast('Datos sincronizados con el servidor.', 'success');

      if (window.refreshDashboard) window.refreshDashboard();

    } catch (err) {
      console.warn('[SyncManager] Backend no disponible, datos guardados localmente.');
      showToast('Error de sincronización: Backend no disponible.', 'error');
    } finally {
      isSyncing = false;
      updateSyncStatusUI(false);
    }
  }

  // Escuchar eventos de red
  window.addEventListener('online', () => {
    console.log('[Network] Conexión recuperada.');
    showToast('Conexión a internet recuperada.', 'info');
    sync();
  });

  function triggerSync() {
    sync();
  }

  // --- UI Utils ---
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) {
      console.warn('Toast container not found. Message:', message);
      return;
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<div class="toast-message">${message}</div>`;
    container.appendChild(toast);

    // Fade in
    setTimeout(() => toast.classList.add('active'), 10);

    // Auto remove
    setTimeout(() => {
      toast.classList.remove('active');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  function updateSyncStatusUI(syncing) {
    const connBadge = document.getElementById('connection-status');
    if (!connBadge) return;
    if (!navigator.onLine) {
      connBadge.textContent = '● Sin conexion';
      connBadge.className = 'conn-badge offline';
    } else if (syncing) {
      connBadge.textContent = '↻ Sincronizando...';
      connBadge.className = 'conn-badge warning'; // Need to add warning class in css if wanted, else blue
      connBadge.style.background = '#dbeafe';
      connBadge.style.color = '#1e40af';
    } else {
      connBadge.textContent = '● En linea (Sincronizado)';
      connBadge.className = 'conn-badge online';
      connBadge.style.background = '#d1fae5';
      connBadge.style.color = '#065f46';
    }
  }

  return { sync, triggerSync, updateSyncStatusUI };
})();

// ==============================================
// CAPA DE LÓGICA - StateCalculator
// ==============================================
const StateCalculator = (() => {
  const STATUS_ORDER = ['enviado', 'asignado', 'en-revision', 'revisado', 'decision'];
  const STATUS_LABELS = { 'enviado': 'Enviado', 'asignado': 'Asignado', 'en-revision': 'En Revisión', 'revisado': 'Revisado', 'decision': 'Decisión Final', 'aceptado': 'Aceptado', 'rechazado': 'Rechazado' };

  function getEditorStats(articles) {
    const today = new Date().toISOString().split('T')[0];
    const total = articles.length;
    const pending = articles.filter(a => a.status === 'enviado').length;
    const inReview = articles.filter(a => a.status === 'en-revision' || a.status === 'asignado').length;
    const completed = articles.filter(a => a.status === 'revisado' || a.status === 'decision' || a.status === 'aceptado' || a.status === 'rechazado').length;
    const overdue = articles.filter(a => a.dueDate && a.dueDate < today && a.status !== 'revisado' && a.status !== 'decision' && a.status !== 'aceptado' && a.status !== 'rechazado').length;
    return { total, pending, inReview, completed, overdue };
  }

  function getReviewerStats(articles, reviewerName) {
    const myArticles = articles.filter(a => a.reviewer === reviewerName);
    const today = new Date().toISOString().split('T')[0];
    const pendingReview = myArticles.filter(a => a.status === 'asignado' || a.status === 'en-revision').length;
    const completed = myArticles.filter(a => a.status === 'revisado' || a.status === 'aceptado' || a.status === 'rechazado').length;
    const overdue = myArticles.filter(a => a.dueDate && a.dueDate < today && a.status !== 'revisado' && a.status !== 'decision' && a.status !== 'aceptado' && a.status !== 'rechazado').length;
    return { total: myArticles.length, pendingReview, completed, overdue };
  }

  function getAuthorStats(articles, authorName) {
    const myArticles = articles.filter(a => a.author === authorName);
    const total = myArticles.length;
    const inProgress = myArticles.filter(a => a.status !== 'revisado' && a.status !== 'decision' && a.status !== 'aceptado' && a.status !== 'rechazado').length;
    const completed = myArticles.filter(a => a.status === 'revisado' || a.status === 'decision' || a.status === 'aceptado' || a.status === 'rechazado').length;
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
    if (article.status === 'revisado' || article.status === 'decision' || article.status === 'aceptado' || article.status === 'rechazado') return { label: 'Completado' };
    if (!article.dueDate) return { label: 'Sin fecha' };

    const daysLeft = Math.ceil((new Date(article.dueDate) - new Date(today)) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return { label: `${Math.abs(daysLeft)}d atrasado` };
    if (daysLeft <= 5) return { label: `${daysLeft}d restantes` };
    return { label: `${daysLeft}d restantes` };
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

  const roleScreen = document.getElementById('role-screen');
  const dashboardScreen = document.getElementById('dashboard-screen');
  const roleBtns = document.querySelectorAll('.role-btn');
  const changeRoleBtn = document.getElementById('change-role-btn');
  const roleBadge = document.getElementById('role-badge');
  const statsRow = document.getElementById('stats-row');
  const tableTitle = document.getElementById('table-title');
  const tableHeader = document.getElementById('table-header');
  const tableBody = document.getElementById('table-body');
  const emptyMsg = document.getElementById('empty-msg');

  // Modal references
  const actionModal = document.getElementById('action-modal');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const modalTitle = document.getElementById('modal-title');
  const actionForm = document.getElementById('action-form');
  const modalBody = document.getElementById('modal-body');

  let currentAction = null;
  let currentArticleId = null;

  async function init() {
    await ArticleStorage.init();

    _bindEvents();
    SyncManager.updateSyncStatusUI();

    // Auto sync on start
    await SyncManager.sync();

    // Export so SyncManager can refresh UI on pull
    window.refreshDashboard = async () => {
      if (currentRole) await _renderDashboard();
    };

    window.openCreateModal = _showCreateModal;
    window.openAssignModal = _showAssignModal;
    window.openReviewModal = _showReviewModal;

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
    window.addEventListener('offline', () => SyncManager.updateSyncStatusUI(false));

    closeModalBtn.addEventListener('click', _closeModal);
    window.addEventListener('click', (e) => {
      if (e.target === actionModal) _closeModal();
    });
    actionForm.addEventListener('submit', _handleFormSubmit);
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

  async function _showDashboard() {
    roleScreen.classList.remove('active');
    dashboardScreen.classList.add('active');

    const roleNames = { editor: 'Editor', reviewer: 'Revisor', author: 'Autor' };
    roleBadge.textContent = roleNames[currentRole];
    roleBadge.className = `badge badge-${currentRole}`;

    await _renderDashboard();
  }

  async function _renderDashboard() {
    const articles = await ArticleStorage.findAll();

    switch (currentRole) {
      case 'editor': _renderEditorDashboard(articles); break;
      case 'reviewer': _renderReviewerDashboard(articles); break;
      case 'author': _renderAuthorDashboard(articles); break;
    }
  }

  function _openModal(title, html, action, articleId = null) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    currentAction = action;
    currentArticleId = articleId;
    actionModal.classList.add('active');
  }

  function _closeModal() {
    actionModal.classList.remove('active');
    actionForm.reset();
    currentAction = null;
    currentArticleId = null;
  }

  async function _handleFormSubmit(e) {
    e.preventDefault();
    const formData = new FormData(actionForm);
    const data = Object.fromEntries(formData.entries());

    let result;
    if (currentAction === 'create') {
      result = await ArticleStorage.save({
        title: data.title,
        author: 'Carlos Méndez', // Hardcoded as the current logged-in author
        area: data.area
      });
    } else if (currentAction === 'assign') {
      result = await ArticleStorage.update(currentArticleId, {
        reviewer: data.reviewer,
        dueDate: data.dueDate,
        status: 'asignado',
        assignedDate: new Date().toISOString().split('T')[0]
      });
    } else if (currentAction === 'review') {
      result = await ArticleStorage.update(currentArticleId, {
        status: data.status,
        completedDate: data.status === 'revisado' ? new Date().toISOString().split('T')[0] : null
      });
    }

    if (result && result.success) {
      let successMessage = 'Operación completada con éxito.';
      if (currentAction === 'create') successMessage = '¡Artículo creado con éxito!';
      else if (currentAction === 'assign') successMessage = 'Artículo asignado con éxito.';
      else if (currentAction === 'review') successMessage = 'Revisión de artículo actualizada.';
      showToast(successMessage, 'success');
      _closeModal();
      await _renderDashboard();
    } else {
      showToast('Error: ' + (result?.error || 'Error al guardar'), 'error');
    }
  }

  function _showCreateModal() {
    const html = `
      <div class="form-group">
        <label>Título del Artículo</label>
        <input type="text" name="title" class="form-control" required minlength="3">
      </div>
      <div class="form-group">
        <label>Área Temática</label>
        <input type="text" name="area" class="form-control" required>
      </div>
    `;
    _openModal('Nuevo Artículo', html, 'create');
  }

  function _showAssignModal(id) {
    const html = `
      <div class="form-group">
        <label>Asignar a Revisor</label>
        <select name="reviewer" class="form-control" required>
          <option value="">Seleccione...</option>
          <option value="Dra. Elena Ríos">Dra. Elena Ríos</option>
          <option value="Dr. Marco Fuentes">Dr. Marco Fuentes</option>
          <option value="Dr. Javier Herrera">Dr. Javier Herrera</option>
        </select>
      </div>
      <div class="form-group">
        <label>Fecha Límite</label>
        <input type="date" name="dueDate" class="form-control" required>
      </div>
    `;
    _openModal(`Asignar Revisor para ${id}`, html, 'assign', id);
  }

  function _showReviewModal(id) {
    const html = `
      <div class="form-group">
        <label>Veredicto / Estado de Revisión</label>
        <select name="status" class="form-control" required>
          <option value="en-revision">En Revisión (Progreso)</option>
          <option value="revisado">Revisado (Aprobado)</option>
        </select>
      </div>
    `;
    _openModal(`Evaluar Artículo ${id}`, html, 'review', id);
  }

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
      ${stats.overdue > 0 ? `<div class="stat-card red"><div class="stat-label">Atrasados</div><div class="stat-value">${stats.overdue}</div><div class="stat-detail">Requieren atencion</div></div>` : ''}
    `;

    tableTitle.textContent = 'Panel de Control - Todos los Artículos';
    tableHeader.innerHTML = `<th>ID</th><th>Título</th><th>Autor</th><th>Revisor</th><th>Estado</th><th>Semáforo</th><th>Acción</th>`;
    _fillTableBody(articles, a => {
      const light = StateCalculator.getTrafficLight(a);
      return `<tr>
        <td><strong>${a.id}</strong></td><td>${a.title}</td><td>${a.author}</td>
        <td>${a.reviewer || '<em style="color:#999">Sin asignar</em>'}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td>${light.label}</td>
        <td>${a.status === 'enviado' ? `<button class="btn-action" onclick="window.openAssignModal('${a.id}')">Asignar</button>` : ''}</td>
      </tr>`;
    });
  }

  function _renderReviewerDashboard(articles) {
    const reviewerName = 'Dra. Elena Ríos';
    const stats = StateCalculator.getReviewerStats(articles, reviewerName);
    const myArticles = articles.filter(a => a.reviewer === reviewerName);

    statsRow.innerHTML = `
      <div class="stat-card blue"><div class="stat-label">Mis Asignaciones</div><div class="stat-value">${stats.total}</div></div>
      <div class="stat-card yellow"><div class="stat-label">Pendientes</div><div class="stat-value">${stats.pendingReview}</div></div>
      <div class="stat-card green"><div class="stat-label">Completadas</div><div class="stat-value">${stats.completed}</div></div>
      ${stats.overdue > 0 ? `<div class="stat-card red"><div class="stat-label">Atrasados</div><div class="stat-value">${stats.overdue}</div></div>` : ''}
    `;

    tableTitle.textContent = `Mis Revisiones — ${reviewerName}`;
    tableHeader.innerHTML = `<th>ID</th><th>Título</th><th>Área</th><th>Estado</th><th>Fecha Límite</th><th>Acción</th>`;
    _fillTableBody(myArticles, a => {
      const light = StateCalculator.getTrafficLight(a);
      return `<tr>
        <td><strong>${a.id}</strong></td><td>${a.title}</td><td>${a.area}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td>${a.dueDate || 'N/A'}</td>
        <td>${(a.status === 'asignado' || a.status === 'en-revision') ? `<button class="btn-action" onclick="window.openReviewModal('${a.id}')">Evaluar</button>` : ''}</td>
      </tr>`;
    });
  }

  function _renderAuthorDashboard(articles) {
    const authorName = 'Carlos Méndez';
    const stats = StateCalculator.getAuthorStats(articles, authorName);
    const myArticles = articles.filter(a => a.author === authorName);

    statsRow.innerHTML = `
      <div class="stat-card blue"><div class="stat-label">Mis Artículos</div><div class="stat-value">${stats.total}</div></div>
      <div class="stat-card yellow"><div class="stat-label">En Proceso</div><div class="stat-value">${stats.inProgress}</div></div>
      <div class="stat-card green"><div class="stat-label">Finalizados</div><div class="stat-value">${stats.completed}</div></div>
    `;

    tableTitle.innerHTML = `Mis Envíos — ${authorName} <button class="btn-primary" style="float: right; padding: 6px 14px; font-size: 0.8rem;" onclick="window.openCreateModal()">+ Nuevo Artículo</button>`;
    tableHeader.innerHTML = `<th>ID</th><th>Título</th><th>Estado</th><th>Progreso</th>`;
    _fillTableBody(myArticles, a => {
      const pClass = StateCalculator.getProgressClass(a.status);
      const pct = StateCalculator.getProgressPercent(a.status);
      return `<tr>
        <td><strong>${a.id}</strong></td><td>${a.title}</td>
        <td><span class="status-pill status-${a.status}">${StateCalculator.getStatusLabel(a.status)}</span></td>
        <td><div class="progress-bar-container"><div class="progress-bar-fill ${pClass}"></div></div><small style="color:#6b7280">${pct}%</small></td>
      </tr>`;
    });
  }

  function _fillTableBody(items, mapFn) {
    if (items.length === 0) {
      tableBody.innerHTML = '';
      emptyMsg.style.display = 'block';
    } else {
      emptyMsg.style.display = 'none';
      tableBody.innerHTML = items.map(mapFn).join('');
    }
  }

  return { init };
})();

// -------- BOOTSTRAP --------
document.addEventListener('DOMContentLoaded', () => {
  App.init();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('[LIBRO] Service Worker registrado:', reg.scope))
      .catch(err => console.warn('[LIBRO] Service Worker error:', err));
  }
});
