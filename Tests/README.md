# Pruebas

`npm run test:coverage` ejecuta Vitest con el builder oficial de Angular. `vitest.config.ts` establece mínimos del 91% para sentencias, ramas, funciones y líneas. `angular.json` descubre las pruebas compartidas y las de las dos features.

- `features/quotation/tests`: carpeta reservada para una historia posterior.
- `features/login/tests`: contratos de autenticación, validaciones, contraseña visible, duplicados, retorno seguro, sesión protegida, cierre y expiración.
- `session-store.spec.ts`: estado en memoria, expiración, reemplazo y limpieza de temporizadores.
- `auth-interceptor.spec.ts`: Bearer solo para el backend, redirección por 401 con y sin token, expiración antes del envío y durante la petición, login y cotizador públicos, 403 y conservación de sesiones nuevas ante respuestas de solicitudes anteriores autenticadas o anónimas.
- `routing.spec.ts`: portada pública, botón Login, carga diferida y guard de sesión, utilizando los proveedores reales de la aplicación.
- `api-client.spec.ts`, `http-errors.spec.ts`, `shared-components.spec.ts`: HTTPS, transporte, mensajes y controles compartidos.

Las fixtures de `Tests/fixtures` contienen exclusivamente datos de prueba. Los precios reales llegan desde el backend; no se usan fixtures durante la ejecución de la aplicación.

La cobertura incluye `src/app/**/*.ts`, excepto pruebas y constantes generadas desde `.env`. No se excluyen servicios, componentes, rutas, guards, interceptores ni lógica de cálculo. Los reportes HTML y LCOV se generan en `coverage/`.
