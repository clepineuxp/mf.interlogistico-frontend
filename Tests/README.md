# Pruebas

`npm run test:coverage` ejecuta Vitest con el builder oficial de Angular. `vitest.config.ts` establece mínimos del 91% para sentencias, ramas, funciones y líneas. `angular.json` descubre las pruebas compartidas y las de las tres features.

- `features/quotation/tests`: ejemplos del enunciado, límites, decimales, carga de tarifas, estimación, respuesta del servidor, errores y cancelación de resultados desactualizados.
- `features/login/tests`: contratos de autenticación, validaciones, contraseña visible, duplicados, retorno seguro, sesión protegida, cierre y expiración.
- `session-store.spec.ts`: estado en memoria, expiración, reemplazo y limpieza de temporizadores.
- `auth-interceptor.spec.ts`: Bearer solo para el backend, redirección por 401 con y sin token, expiración antes del envío y durante la petición, login y cotizador públicos, 403 y conservación de sesiones nuevas ante respuestas de solicitudes anteriores autenticadas o anónimas.
- `routing.spec.ts`: portada pública, botón Login, carga diferida y guard de sesión, utilizando los proveedores reales de la aplicación.
- `api-client.spec.ts`, `http-errors.spec.ts`, `shared-components.spec.ts`: HTTPS, transporte, mensajes y controles compartidos.

Las fixtures de `Tests/fixtures` contienen exclusivamente datos de prueba. Los precios reales llegan desde el backend; no se usan fixtures durante la ejecución de la aplicación.

La cobertura incluye `src/app/**/*.ts`, excepto pruebas y constantes generadas desde `.env`. No se excluyen servicios, componentes, rutas, guards, interceptores ni lógica de cálculo. Los reportes HTML y LCOV se generan en `coverage/`.

- features/shipments/tests: contratos de remitente/destinatario, documentos por tipo, nombres Unicode, decimales, catálogo, límites, registro, rechazo del servidor, duplicados y cancelación al salir.
- input-filter.spec.ts: controles de teclado, pegado, selección, precisión decimal, composición y atajos.
- routing.spec.ts también verifica la protección de /envios/nuevo y el envío de Bearer al catálogo.

- searchable-select.spec.ts: búsqueda sin tildes, selección obligatoria, teclado, accesibilidad, reinicio y estado deshabilitado.
- shipments: avance y colapso de secciones, enfoque de campos incompletos, conservación de datos y desglose reactivo con parámetros del servidor.
- quotation: pruebas existentes verifican que la extracción de componentes y cálculo compartidos conserva el cotizador público.

- shipments: guía real de la respuesta, enfoque de la confirmación, bloqueo de encabezados/controles tras éxito, reinicio explícito y resumen con tarifas confirmadas diferentes de la estimación. Cambios posteriores del borrador no borran el éxito ni alteran el cobro guardado; el cliente no envía consecutivos ni importes.

- quote-parameters-monitor.spec.ts: actualización periódica y por foco/visibilidad, pausa, cancelación, ausencia de solapamientos, recuperación de errores y liberación de recursos.
- quotation y shipments: cambios de tarifas/rangos/límites sin borrar formularios, bloqueo de estimaciones desactualizadas, conservación de confirmaciones con parámetros iguales y de comprobantes registrados.
- quotation-domain: comparación de todos los parámetros y redondeo de medios centavos equivalente al backend, incluyendo peso, recargo e IVA.

- quote-summary.spec.ts: renderizado real del componente compartido con locale es-CO; precisión de etiquetas de recargo/IVA e importes para cotización verificada y cobro registrado. Incluye tasas habituales sin ceros finales, coeficientes de seis decimales, tasa mínima positiva, límites de 0%/100% y valor próximo a 100%.

`package-suggestions.spec.ts` cubre conversión volumétrica configurable, proporción 1:1:1, precisión de tres decimales, valores vacíos/parciales/inválidos, parámetros ausentes y controles deshabilitados. Comprueba blur real del componente compartido, conservación del valor declarado, edición y reinicio del aviso. Las pruebas de quotation y shipments verifican recálculo reactivo y contrato enviado al registrar, conservando el bloqueo posterior.

- features/documents/tests: protected routes, JWT Bearer, full stored waybill, invoice holder always sender, immutable server amounts and rate precision, historical record without invoice, invalid/missing guide, retries, stale-request cancellation and 401 redirection. Shipment tests verify document actions use the guide received after success.
- document-printer.spec.ts: native print invocation and a document without browser window. The print layout hides application navigation/footer and document actions in A4 output; physical printing is a user action.

- HU-04 step workflow: navigation across registration/waybill/invoice/finish without refetching costs or resubmitting sales, completion indicators, initially disabled future steps, immutable server data on returning to registration, and blank new registrations from both documents and finish. Document failures preserve the successful locked registration; retry performs only GET. Existing protected document URLs use the same completion flow. Shared step controls and footer navigation stay outside printable document sheets.

- sales/tests: protected report/Bearer/401, shared table columns and values, all pages with invalid page guards, empty/loading/error/retry, refresh and cancellation, historical invoice disabled, and overlay previews from each row without leaving the report or losing its page. Preview and sale-flow tests assert identical document markup. Printing uses the shared printer without posting new sales; registration remains a separate explicit action.

- modal.spec.ts: native-dialog boundary, accessible title, close/Escape/backdrop, focus restoration and teardown. JSDOM lacks showModal/close, so isolated test support models those native methods only; real Chrome checks validate overlay/top-layer behavior and complete multipage printing. Sales tests cover modal loading, document retry/401/cancellation, stale guide selection, historical invoices and report state preservation.
