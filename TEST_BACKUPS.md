# Pruebas del Sistema de Backups

## Prueba 1: Configuración Inicial

### API Laravel
1. Ejecutar migraciones:
   ```bash
   php artisan migrate
   ```

2. Verificar que la tabla `backups` exista:
   ```bash
   php artisan db:show --table=backups
   ```

3. Crear un usuario de prueba:
   ```bash
   php artisan tinker
   ```
   ```php
   $user = \App\Models\User::create([
       'name' => 'Test User',
       'email' => 'test@novuspos.com',
       'password' => bcrypt('password123')
   ]);
   ```

### Aplicación de Escritorio
1. Verificar configuración en `.env`:
   ```
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   NOVUS_API_URL=http://localhost:8000/api/v1
   ```

2. Compilar la aplicación:
   ```bash
   npm run build
   ```

## Prueba 2: Autenticación

1. Iniciar la API Laravel:
   ```bash
   php artisan serve
   ```

2. En la aplicación de escritorio:
   - Iniciar sesión con las credenciales del usuario de prueba
   - Verificar que se obtenga un token de autenticación

## Prueba 3: Crear Backup Local

1. En la aplicación de escritorio:
   - Ir a Configuración → Centro de respaldo
   - Hacer clic en "Crear respaldo ahora"
   - Verificar que se cree el backup local
   - Confirmar mensaje de éxito

## Prueba 4: Subir Backup a la Nube

1. Con el usuario autenticado:
   - Crear otro backup
   - Verificar que se suba a la API
   - Confirmar en la API que el backup se asocie al usuario correcto

2. Verificar en la API:
   ```bash
   curl -H "Authorization: Bearer <TOKEN>" \
        http://localhost:8000/api/v1/backups/latest
   ```

## Prueba 5: Descargar Backup desde la Nube

1. En un equipo diferente (o reinstalar la aplicación):
   - Iniciar sesión con el mismo usuario
   - Ir a Configuración → Centro de respaldo
   - Hacer clic en "Descargar último backup de la nube"
   - Verificar que se descargue y restaure correctamente
   - Confirmar que la aplicación se reinicie

## Prueba 6: Restaurar Backup Local

1. Crear un backup local
2. Restaurar desde archivo:
   - Seleccionar "Seleccionar respaldo y restaurar"
   - Elegir el archivo de backup
   - Confirmar la restauración
   - Verificar que la aplicación se reinicie

## Prueba 7: Validaciones de Seguridad

1. **Usuario no autenticado**:
   - Intentar subir backup sin token → Debe fallar
   - Intentar descargar backup sin token → Debe fallar

2. **Usuario incorrecto**:
   - Usar token de otro usuario para acceder a backups → Debe fallar

3. **Archivo corrupto**:
   - Intentar subir archivo no SQLite → Debe fallar
   - Intentar restaurar archivo corrupto → Debe fallar

## Prueba 8: Rendimiento

1. **Backup grande**:
   - Crear base de datos con muchos registros
   - Medir tiempo de creación/subida
   - Verificar que no exceda timeout

2. **Conexión lenta**:
   - Simular conexión lenta
   - Verificar manejo de timeouts

## Verificación Final

### API Laravel
- [ ] Endpoints funcionando
- [ ] Autenticación requerida
- [ ] Backups asociados a usuarios
- [ ] Validación de archivos
- [ ] Manejo de errores

### Aplicación de Escritorio
- [ ] Autenticación funciona
- [ ] Creación de backups locales
- [ ] Subida a la nube
- [ ] Descarga desde la nube
- [ ] Restauración local
- [ ] Manejo de errores
- [ ] Interfaz de usuario

### Integración
- [ ] Comunicación API-aplicación
- [ ] Sincronización de tokens
- [ ] Flujo completo funciona
- [ ] Datos persistentes entre equipos

## Solución de Problemas Comunes

### Error: "No hay token de autenticación"
1. Verificar que el usuario haya iniciado sesión
2. Revisar logs de autenticación
3. Confirmar que el token se pase en headers

### Error: "Timeout al conectar con la API"
1. Verificar que la API esté ejecutándose
2. Revisar configuración de URL
3. Aumentar timeout si es necesario

### Error: "Backup no encontrado"
1. Verificar que se haya subido al menos un backup
2. Confirmar ID de usuario
3. Revisar permisos de archivos en servidor

### Error: "Archivo corrupto"
1. Verificar integridad del archivo SQLite
2. Revisar proceso de creación de backup
3. Probar con base de datos pequeña primero