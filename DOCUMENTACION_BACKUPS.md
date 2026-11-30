# Sistema de Backups NovusPOS - Documentación

## Arquitectura del Sistema

El sistema de backups de NovusPOS permite a los usuarios:
1. **Crear backups locales** en su equipo
2. **Subir backups a la nube** (API Laravel) asociados a su cuenta
3. **Descargar backups desde la nube** en cualquier equipo donde inicien sesión
4. **Restaurar backups** tanto locales como de la nube

## Componentes

### 1. API Laravel (Backend)
- **Modelo**: `Backup` en `app/Models/Backup.php`
- **Controlador**: `BackupController` en `app/Http/Controllers/Api/V1/Backup/`
- **Servicio**: `BackupService` en `app/Services/Backup/`
- **Migración**: `create_backups_table.php`
- **Endpoints**:
  - `GET /api/v1/backups/latest` - Obtener el último backup del usuario
  - `POST /api/v1/backups` - Subir un nuevo backup
  - `GET /api/v1/backups/download` - Descargar el último backup

### 2. Aplicación de Escritorio (Electron)
- **Adaptador de Subida**: `LaravelDatabaseBackupAdapter`
- **Adaptador de Descarga**: `LaravelBackupDownloadAdapter`
- **Servicio**: `DatabaseMaintenanceService`
- **Interfaz**: `DatabaseBackupModal` en el panel de configuración

## Flujo de Trabajo

### Subida de Backups a la Nube
1. Usuario inicia sesión en la aplicación de escritorio
2. El token de autenticación se almacena en el adaptador de Laravel
3. Cuando el usuario crea un backup:
   - Se genera un archivo SQLite local
   - Se calcula el hash SHA256 para integridad
   - El adaptador envía el archivo a la API con el token del usuario
   - La API asocia el backup al ID del usuario autenticado

### Descarga de Backups desde la Nube
1. Usuario inicia sesión en un equipo diferente
2. En el panel de backups, selecciona "Descargar desde la nube"
3. El adaptador de descarga:
   - Usa el token de autenticación del usuario
   - Solicita el último backup a la API
   - Descarga el archivo SQLite
   - Restaura la base de datos local
   - Reinicia la aplicación

## Configuración Requerida

### API Laravel
1. Asegurar que la tabla `backups` exista con la migración
2. Configurar almacenamiento en `config/filesystems.php`:
   ```php
   'backups' => [
       'driver' => 'local',
       'root' => storage_path('app/backups'),
   ],
   ```

### Aplicación de Escritorio
1. Configurar la URL de la API en `.env`:
   ```
   VITE_API_BASE_URL=http://tu-api.com/api/v1
   NOVUS_API_URL=http://tu-api.com/api/v1
   ```

## Seguridad

1. **Autenticación**: Todos los endpoints requieren token Bearer (Sanctum)
2. **Integridad**: Se verifica hash SHA256 de los archivos
3. **Aislamiento**: Cada usuario solo puede acceder a sus propios backups
4. **Validación**: Se verifica formato y tamaño de los archivos

## Consideraciones Técnicas

### Límites
- Tamaño máximo de backup: Configurable en la API
- Frecuencia de backups: Controlada por el usuario
- Retención: Solo se mantiene el último backup por usuario

### Rendimiento
- Compresión automática de archivos SQLite
- Timeout configurable para operaciones largas
- Manejo de errores con reintentos inteligentes

## Solución de Problemas

### Problemas Comunes

1. **"No hay token de autenticación"**
   - Verificar que el usuario haya iniciado sesión
   - Confirmar que el token se esté pasando correctamente

2. **"Error al subir backup"**
   - Verificar conexión a internet
   - Confirmar permisos de escritura en la API
   - Revisar logs de Laravel

3. **"Backup no encontrado en la nube"**
   - Asegurar que se haya subido al menos un backup
   - Verificar que el usuario sea el mismo

### Logs
- API Laravel: `storage/logs/laravel.log`
- Aplicación de escritorio: Consola de desarrollo (F12)

## Mejoras Futuras

1. **Backups incrementales**: Solo enviar cambios
2. **Programación automática**: Backups en horarios específicos
3. **Múltiples versiones**: Mantener historial de backups
4. **Notificaciones**: Alertas cuando se crean/restauran backups
5. **Estadísticas**: Reportes de uso de espacio y frecuencia