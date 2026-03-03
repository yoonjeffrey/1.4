# LIBRO - PWA de Revisión por Pares
**Meta 1.7: Arquitectura Offline-First**

## Novedades del Incremento 1.7
- **Frontend Refactorizado (IndexedDB):** La persistencia local y asíncrona de artículos abandona `localStorage` en favor de la robustez de `IndexedDB`.
- **Backend Node.js + Express:** Nueva API RESTful local para sincronización centralizada.
- **Base de Datos Centralizada:** MariaDB (`libro_db`).
- **SyncManager:** Motor de sincronización local-remoto que transfiere el estado Offline-First a la Base de Datos al detectar que el dispositivo posee conexión.

## Instrucciones de Configuración y Prueba

### 1. Iniciar Base de Datos Local
1. Asegúrate de tener **MariaDB** instalado y ejecutándose (`brew services start mariadb`).
2. Verifica que el esquema se haya creado: `mysql -u yoonjeffrey < backend/schema.sql` (Reemplazando por tu usuario de OS local si es necesario).

### 2. Iniciar Servidor (Backend)
1. Navega a la carpeta `/backend`:
   ```bash
   cd backend
   npm install
   node server.js
   ```
2. El servidor API correrá en `http://localhost:3000`.

### 3. Iniciar PWA (Frontend)
1. Sirve la raíz del proyecto usando un servidor estático ligero:
   ```bash
   npx serve . -p 8080
   ```
2. Abre `http://localhost:8080` en tu navegador. 

### 4. Flujo de Prueba Offline-First
1. **Modo Online**: Entra como Autor, notarás el Badge `● En línea (Sincronizado)`.
2. **Desconectar**: En Chrome DevTools > pestaña Network > Cambiar a `Offline`. El Badge de la PWA cambiará a `● Sin conexión`.
3. **Guardar en Offline**: Crea o edita algún artículo forzando la ejecución de `ArticleStorage.save({title: 'Test', author: 'Test', area:'Test'})` en la consola. El artículo se guardará transparentemente en **IndexedDB**.
4. **Reconectar**: Regresa la pestaña Network a `Online`. Observarás el badge cambiar a `↻ Sincronizando...` por una fracción de segundo, validando la lógica `SyncManager.triggerSync()`. El artículo se enviará automáticamente al Backend Server para ser persistido en MariaDB.
