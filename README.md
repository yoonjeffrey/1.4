# LIBRO - Plataforma de Revisión por Pares Académica

## Descripción
**LIBRO** es una Progressive Web App (PWA) diseñada para optimizar el proceso de revisión por pares en revistas académicas. Reemplaza la coordinación manual por email/Excel con una plataforma centralizada, transparente y funcional offline.

## MVP - Features Principales
1. **Gestor de Flujo de Artículos** — Registro y asignación de revisores.
2. **Smart Review Offline** — Evaluación estructurada sin conexión a internet.
3. **Dashboard de Transparencia** — Vista de estado adaptada al rol.

## Primer Incremento (v0.1)
Este entregable implementa el **Dashboard de Transparencia** con las siguientes funcionalidades:

- ✅ Selector de rol (Editor / Revisor / Autor)
- ✅ Dashboard del **Editor**: Tarjetas de estadísticas + tabla con semáforos (🟢🟡🔴)
- ✅ Dashboard del **Revisor**: Artículos asignados y fechas límite
- ✅ Dashboard del **Autor**: Progreso visual (barras) de sus artículos
- ✅ Datos de demostración precargados en `localStorage`
- ✅ Detección de conectividad (online/offline)
- ✅ Service Worker para funcionalidad offline
- ✅ Manifest para instalación como PWA

## Tecnologías
| Tecnología | Uso |
|---|---|
| HTML5 | Estructura semántica |
| CSS3 (Grid/Flexbox) | Estilos responsive |
| JavaScript ES6 (Vanilla) | Lógica de aplicación |
| localStorage | Persistencia de datos |
| Service Worker API | Cache offline |
| Web App Manifest | Instalabilidad PWA |

**Cero dependencias externas.** No se requiere npm, bundler ni frameworks.

## Instrucciones de Ejecución

### Opción 1: Servidor local (recomendada para PWA)
```bash
# Con Python 3
cd /ruta/a/1.4
python3 -m http.server 8080

# Abrir en navegador
open http://localhost:8080
```

### Opción 2: Extensión VS Code
1. Instalar la extensión **Live Server** en VS Code.
2. Abrir la carpeta `1.4/` en VS Code.
3. Click derecho en `index.html` → **Open with Live Server**.

### Opción 3: Abrir directamente
Abrir `index.html` directamente en el navegador.
> **Nota:** El Service Worker requiere un servidor HTTP para funcionar. Al abrir directamente (`file://`), la funcionalidad offline no estará disponible.

## Estructura del Proyecto
```
1.4/
├── index.html        # App Shell (estructura HTML)
├── styles.css        # Estilos (responsive, dark theme de roles)
├── app.js            # Lógica: ArticleStorage + StateCalculator + App
├── sw.js             # Service Worker (Cache First)
├── manifest.json     # Metadata PWA para instalación
└── README.md         # Este archivo
```

## Arquitectura por Capas
```
┌──────────────────────────────────┐
│  UI (Presentación)               │
│  RoleSelector · StatusDashboard  │
├──────────────────────────────────┤
│  Lógica de Negocio               │
│  StateCalculator · ArticleManager│
├──────────────────────────────────┤
│  Persistencia                    │
│  ArticleStorage (localStorage)   │
├──────────────────────────────────┤
│  Infraestructura PWA             │
│  Service Worker · manifest.json  │
└──────────────────────────────────┘
```

## Autor
Jose Martin Olguin Espinoza — Ingeniería de Software (ISA/IA)
