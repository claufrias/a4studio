# Registro privado de tiendas

El editor pide el número de tienda una vez por navegador y guarda la elección en localStorage. Si no hay conexión continúa funcionando y vuelve a enviar el registro pendiente al abrir de nuevo. No recoge identificadores de personas, cuentas, dispositivos ni precios.

Crear una base D1 dedicada en el plan gratuito de Cloudflare, ejecutar schema.sql, crear un Worker con worker.mjs y vincular esa base con el nombre DB. Configurar la URL HTTPS del Worker terminada en /registrar en index.html (A4_STORE_REGISTRY_ENDPOINT). No publicar hasta verificar que POST funciona. No se requiere incluir credenciales en el editor.

El endpoint solo inserta números válidos y no devuelve la lista. La fecha de primera alta se asigna desde el servidor; registrar la misma tienda no duplica filas. Origin es una restricción de navegadores, no autenticación: puesto que el editor es público, los números son autodeclarados y no equivalen a una tienda verificada. No se usa este registro para autorización ni para contar usuarios.

Para consultar desde la cuenta propietaria en Cloudflare D1, ejecutar:
```sql
SELECT store_number AS tienda, first_registered_at AS primera_alta FROM stores ORDER BY CAST(store_number AS INTEGER);
```
Exportar el resultado a CSV desde las herramientas de la base. No publicar la base, no compartir claves.
