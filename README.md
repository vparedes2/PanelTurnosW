# Tablero de turnos WTS

Aplicación web (Google Apps Script) para la designación diaria de turnos de WTS: asignar operadores de día y noche por puesto y operación, alertas de doble asignación, francos, novedades y habilitaciones, alta y baja de personal y operaciones, historial de operaciones terminadas e imagen del parte para WhatsApp.

Los datos viven en la planilla de Google Sheets donde está instalado el script, en las hojas `app_*`.

## Estructura

| Ruta | Qué es |
|---|---|
| `src/Code.gs` | Servidor: lectura y escritura en la planilla, usuarios y permisos |
| `src/Index.html` | Pantalla del tablero (HTML, CSS y JS) |
| `dist/Codigo_completo.gs` | Los dos anteriores en un solo archivo, listo para pegar en Apps Script |
| `tools/build.py` | Regenera `dist/Codigo_completo.gs` |
| `tools/harness.py`, `test/mock.js` | Prueba local con una planilla simulada, sin Google |

## Instalación

1. En la planilla: **Extensiones → Apps Script**.
2. Pegar el contenido de `dist/Codigo_completo.gs` en `Código.gs` y guardar.
3. **Implementar → Nueva implementación → Aplicación web**
   - Ejecutar como: *Usuario que accede a la aplicación web*
   - Quién tiene acceso: *Cualquier usuario con una cuenta de Google*
4. Autorizar (Configuración avanzada → Ir a…) y usar el link `/exec`.

Para publicar cambios sin cambiar el link: **Implementar → Administrar implementaciones → lápiz → Nueva versión**.

## Acceso

Cada usuario necesita las dos cosas:
- la planilla compartida con su cuenta de Google (Editor para cargar, Lector para mirar);
- una fila en `app_Usuarios` con `email`, `nombre` y `rol` (`Editor` o `Lectura`).

## Hojas de datos

| Hoja | Columnas |
|---|---|
| `app_Personal` | id, nombre, funcion, legajo, diagrama, inicio_diagrama, venc_licencia, venc_telescopico, venc_hidrogrua, cursos, observaciones, activo, pendiente |
| `app_Operaciones` | id, nombre, tipo, cliente, ubicacion, supervisor, movil_supervisor, estado, turnos, inicio, fin_estimado, fin_real, observaciones, cierre |
| `app_Puestos` | id, op_id, orden, puesto, movil, requisito, turno |
| `app_Novedades` | id, nombre, tipo, desde, hasta |
| `app_Turnos` | fecha, puesto_id, turno, persona, usuario, hora |
| `app_Usuarios` | email, nombre, rol |
| `app_Log` | hora, usuario, accion, detalle |

Las fechas se guardan como texto `aaaa-mm-dd`. Al abrir un día sin turnos cargados (de hoy en adelante), un Editor copia automáticamente la designación del último día cargado.

## Desarrollo

Editar `src/Code.gs` o `src/Index.html`, correr `python3 tools/build.py` y pegar `dist/Codigo_completo.gs` en Apps Script.
