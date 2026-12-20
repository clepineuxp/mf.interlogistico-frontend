# MF.interlogistico-frontend · Frontend

Proyecto Angular `MF.interlogistico-frontend` (paquete npm privado `mf.interlogistico-frontend`) en Angular 22 con cinco features: `quotation`, `login`, `shipments`, `documents` y `sales`. La portada es un cotizador rápido público; el encabezado compartido incluye el botón **Login**. Leer `AGENTS.md` antes de trabajar en el repositorio.

## Ejecutar

Requisitos: Node.js `^22.22.3`, `^24.15.0` o `^26.0.0`, npm y el backend .NET en HTTPS. Ejecutar los comandos desde la raíz del repositorio frontend.

```powershell
npm ci
Copy-Item .env.example .env
npm start
```

La base local ya incluye `.env`; copiar el ejemplo solo es necesario en un clon nuevo. Abrir `http://localhost:4200`.

Para precios y autenticación, iniciar el backend desde su carpeta, con SQL Server disponible:

```powershell
.\scripts\Configurar-Desarrollo.ps1
dotnet dev-certs https --trust
dotnet run --project MS.InterLogistico.backend.Presentacion --launch-profile https
```

El backend aplica las migraciones y carga tarifas y el usuario de prueba de forma idempotente durante desarrollo. Sin backend, las páginas se muestran y ofrecen errores recuperables; el cotizador no inventa tarifas ni muestra precios predeterminados.

## Configuración

La única configuración pública de `.env` es:

```dotenv
API_HOST=https://localhost:7092
```

Debe ser un origen HTTPS sin credenciales, ruta, consulta o fragmento. Los comandos de inicio, compilación y pruebas generan `configuration/environment.generated.ts`; reiniciar el comando si cambia `.env`. Ambos archivos están ignorados por Git. El host se incorpora al JavaScript público y nunca debe contener secretos. El certificado HTTPS del backend debe ser de confianza; no se deshabilitan validaciones en el navegador.

## Features y rutas

| Feature     | Ruta                           | Comportamiento                                                                         |
| ----------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| `quotation` | `/`                            | Cotizador público por peso, medidas y valor declarado                                  |
| `login`     | `/login`                       | Formulario de autenticación JWT                                                        |
| `login`     | `/sesion`                      | Consulta de sesión protegida por guard funcional                                       |
| `shipments` | `/envios/nuevo`                | Registro de envío con flujo por pasos, guía y desglose confirmado, protegido por guard |
| `documents` | `/envios/:guideNumber/remesa`  | Vista imprimible de remesa / guía protegida por guard                                  |
| `documents` | `/envios/:guideNumber/factura` | Vista imprimible de factura al remitente protegida por guard                           |
| `sales`     | `/ventas`                      | Reporte paginado de ventas con reimpresión en modal, protegido por guard               |

Las rutas desconocidas redirigen al cotizador. El usuario puede cotizar sin sesión. Tras autenticarse vuelve a la portada o a la ruta interna que intentaba abrir; se rechazan destinos externos. El encabezado muestra el usuario conectado, acceso a su sesión y cierre de sesión.

```text
src/app/
  features/
    quotation/
      domain/  services/  layouts/  tests/
    login/
      domain/  services/  layouts/  tests/
    documents/            # Remesa y factura al remitente
      domain/  services/  layouts/  tests/
    sales/                # Reporte de ventas y acciones de documentos
      domain/  services/  layouts/  tests/
    shipments/
      domain/  services/  layouts/  tests/
  shared/
    auth/                 # Estado compartido, sin depender de una feature
    http/                 # Cliente HTTPS, interceptor y mensajes de error
    components/           # button, input, select, searchable-select, table, modal, form-step, workflow-steps, package-form, quote-summary
    layouts/              # Encabezado, navegación y pie compartidos
  configuration/
    theme/_tokens.scss
Tests/
  fixtures/  vitest.config.ts  pruebas compartidas y de rutas
```

Los identificadores y modelos propios del frontend están en inglés. Los contratos de transporte conservan los campos en español que entrega la API y se transforman al entrar en cada feature. Todas las variables, propiedades y parámetros tienen tipos explícitos; ESLint impide `var` y `any` explícito.

## Cotización rápida

La feature consulta `GET /api/cotizaciones/parametros` para obtener tarifas, IVA, límites y rangos desde SQL Server. No existen tarifas de producción codificadas en Angular.

El formulario acepta peso en kg, medidas en metros (hasta tres decimales, con coma o punto) y valor declarado entero en COP. Signals y `computed` actualizan el volumen y una estimación preliminar al completar los datos válidos. Se bloquean valores no positivos, volumen excesivo y valor declarado por encima del límite recibido.

**Calcular cotización** envía `POST /api/cotizaciones`. La respuesta del servidor es la que se muestra como cotización verificada, con tarifa por peso, recargo, subtotal, IVA y total. Un `effect` descarta confirmaciones anteriores cuando cambian los datos; editar el formulario cancela solicitudes pendientes para evitar resultados desactualizados.

La cotización no registra una venta, asigna remesa ni genera factura. Origen, destino y datos de personas se capturan en el registro de envíos protegido de la HU-02. Los tres ejemplos y los límites de la prueba técnica están cubiertos por pruebas.

## HU-02 · Registro de envíos

La feature shipments ofrece la ruta protegida /envios/nuevo y un enlace Registrar envío en el encabezado de una sesión activa. El cotizador de la portada sigue siendo público.

El formulario captura remitente y destinatario por separado: tipo y número de documento, primer y segundo nombre, primer y segundo apellido, ciudad, dirección y teléfono. Segundo nombre y segundo apellido son opcionales. CC, CE y NIT admiten dígitos; Pasaporte admite letras ASCII y dígitos. No se inventan longitudes mínimas del documento; se limita a 30 caracteres. Nombres de hasta 60 caracteres admiten letras Unicode, tildes y ñ; teléfono, hasta 20 dígitos; dirección, hasta 200 caracteres, incluyendo #, guion, punto, coma y separadores habituales.

Los controles compartidos incluyen select y un filtro de teclado, beforeinput y pegado, respetando navegación, atajos y composición. Los validadores vuelven a comprobar el valor, incluso si llega programáticamente. Peso y medidas admiten hasta tres decimales con punto o coma; valor declarado, únicamente enteros positivos.

Las ciudades se cargan desde GET /api/ciudades y los límites desde GET /api/cotizaciones/parametros mediante shared/http. Signals calculan volumen y bloqueos; si falta el catálogo no se permite registrar. POST /api/envios envía exclusivamente personas y paquete: el backend obtiene el operador del JWT, recalcula volumen y verifica los límites vigentes.

Se evita el doble envío mientras la operación está pendiente, se muestran errores recuperables y puede iniciarse otro registro tras el éxito. El resultado muestra la guía/remesa generada por SQL Server desde 1000001 y el desglose confirmado del cobro. El GUID se conserva como identificador técnico y no se presenta como número de guía. El JWT y los datos del formulario no se persisten en almacenamiento del navegador.

## Login y sesión

El formulario de login está centrado en una sola columna y permite volver al cotizador público mediante el enlace situado debajo.

Se consume `POST /api/autenticacion/iniciar-sesion` y `GET /api/autenticacion/sesion` por el cliente de `shared/http`.

Credenciales públicas de la prueba técnica:

- Usuario: `operador.prueba`
- Contraseña: `PruebaLogistica!2026`

El JWT y la identidad se mantienen únicamente en memoria mediante Signals; no se guardan en localStorage ni sessionStorage. Recargar la página requiere iniciar sesión otra vez. La expiración limpia la sesión, y la vista protegida vuelve al login. La contraseña del formulario se limpia después de autenticar.

El interceptor funcional añade Bearer únicamente al origen configurado y nunca al endpoint de login ni a destinos externos. Un 401 de una operación protegida limpia el estado y redirige al login conservando la ruta de retorno, incluso si la petición salió sin token o este expiró antes de enviarse. Los errores del login, `GET /api/estado`, `GET /api/cotizaciones/parametros` y `POST /api/cotizaciones` se muestran en su vista sin redirigir ni cerrar una sesión activa; el cotizador sigue siendo público. Las excepciones públicas se identifican por operación, sin extenderse a futuras consultas de cotizaciones. Una solicitud antigua, incluso si salió anónima, no elimina una sesión más reciente. El guard protege `/sesion`, `/envios/nuevo`, `/envios/:guideNumber/remesa`, `/envios/:guideNumber/factura` y `/ventas`; la autorización definitiva continúa en el backend.

El formulario muestra validaciones, errores de credenciales, problemas de conexión y límite de intentos. Permite mostrar/ocultar la contraseña, evita envíos duplicados y cancela la petición al abandonar la vista. Cerrar sesión borra el estado local; revocación de JWT y refresh tokens corresponden a una etapa posterior.

## Tema y componentes compartidos

La marca visible es **Inter - Logistica**. El archivo `public/Icono.svg`, copiado del `Icono.svg` compartido en la raíz de los proyectos, se utiliza sin modificaciones como logo del encabezado y favicon. El título principal de la portada es **Simula tu envio**.

`configuration/theme/_tokens.scss` define la paleta: modo claro, escala de grises y color base `#18191A`. Los estilos comunes de controles se centralizan en `styles.scss`.

Los botones admiten tipo nativo y variantes primaria, secundaria e invertida. Inputs, labels y campos con mensajes de validación mantienen semántica HTML, navegación por teclado y asociaciones accesibles. La tabla compartida (`TableComponent`) y el modal nativo compartido (`ModalComponent`) soportan el reporte de ventas y la vista previa imprimible de documentos. El layout adapta las pantallas a escritorio y móvil.

## Verificación

```powershell
npm run lint
npm run format:check
npm run test:coverage
npm run build
```

Vitest se ejecuta con el builder oficial de Angular. Se exige al menos 91% de sentencias, ramas, funciones y líneas. La cobertura incluye todo `src/app` salvo pruebas y constantes generadas; el bootstrap del navegador queda fuera de ese alcance. Reportes en `coverage/`. Cada feature mantiene sus pruebas y `Tests` contiene las compartidas.

La compilación de producción queda en `dist/MF.interlogistico-frontend/browser`. Configurar el servidor estático para que las rutas de la SPA se resuelvan con `index.html`.

HU-01 a HU-05 están implementadas. Fuera del alcance de las historias solicitadas: administración de usuarios y facturación electrónica fiscal. Referencias: [interceptores funcionales](https://angular.dev/guide/http/interceptors) y [guards de Angular](https://angular.dev/guide/routing/route-guards).

## Refinamiento del flujo de HU-02

Remitente, destinatario y paquete se organizan en secciones plegables. El remitente abre inicialmente; cada sección muestra círculo pendiente o marca de completado en grises. Una persona válida se cierra al seleccionar su ciudad o al salir de la sección; los botones Continuar permiten revisar y avanzar sin perder datos. Las secciones se pueden volver a abrir para editar. Si se intenta registrar con datos faltantes, se abre y enfoca la primera sección incompleta y se indican sus errores.

Los campos de ciudad permiten buscar por ciudad o departamento, ignorando tildes y mayúsculas. Se puede elegir con ratón o flechas y Enter, y cerrar con Escape. Escribir texto libre borra el código anterior: solo una opción seleccionada del catálogo permite completar el contacto.

El formulario de paquete, sus validadores, el cálculo y el desglose visual son compartidos con el cotizador público mediante shared/domain y shared/components. La vista obtiene todos los parámetros y rangos del servidor y recalcula tarifa por peso, recargo, subtotal, IVA y total estimado con Signals. El desglose aparece antes del botón de registro en móvil. La estimación no sustituye la validación del backend ni confirma la venta.

## Guía y cobro al finalizar · adelanto parcial de HU-04

Por solicitud expresa se adelantan dentro de HU-02 el consecutivo y el cobro confirmado de HU-04. POST /api/envios devuelve numeroGuia, cobro, pesoBase, tarifaBase, valorKilogramoAdicional y kilosAdicionales. El frontend envía únicamente personas y paquete; jamás calcula o envía una guía.

Tras el 201 aparece una confirmación con icono de verificación en gris/negro: “La guía **1000001** se generó exitosamente”, utilizando siempre el número real recibido. Las tres secciones se colapsan, mantienen la marca de completado y quedan bloqueadas. El formulario deshabilita sus controles; pulsar encabezados o intentar enviar otra vez no reabre ni duplica el registro.

El componente compartido de desglose pasa de estimación a resumen del cobro registrado: tarifa base y peso incluido, kilos adicionales por tarifa, tarifa por peso, recargo del valor declarado, subtotal, IVA y total. Todos los importes confirmados proceden de la respuesta del backend. Se mantiene el resumen registrado aunque cambien el borrador o el catálogo; **Registrar otro envío** limpia el resultado, habilita los controles y vuelve a abrir el remitente. La portada pública conserva su comportamiento de cotización.

Actualizar y reiniciar el backend antes de utilizar esta pantalla: el contrato de registro y el esquema SQL incorporan campos nuevos. El backend aplica las migraciones en desarrollo; no se debe mantener la versión anterior atendiendo registros durante la actualización.

**Alcance del cierre de HU-02:** registro de envíos con cálculo y componentes compartidos adelantados de HU-03, y guía consecutiva y resumen confirmado adelantados de HU-04 por solicitud expresa. Los documentos imprimibles se incorporan en la feature documents de HU-04, descrita más adelante.

## HU-03 · Tarifas actualizadas y precisión del cálculo

El cotizador público y el registro de envíos observan los parámetros mediante un monitor compartido de shared/services, consumiendo exclusivamente shared/http. Con la página visible se consulta cada cinco segundos y al volver a la ventana o pestaña. El backend lee SQL en cada solicitud; la interfaz detecta cambios en la siguiente actualización, sin recompilar ni recargar la página. La actualización es por consultas periódicas, no por notificaciones push de SQL Server.

Solo se actualizan precios y límites; se conservan ciudades, remitente, destinatario y paquete. Si una tarifa o rango cambia, el cotizador descarta la confirmación anterior y recalcula la estimación mediante Signals. Una respuesta idéntica conserva la confirmación. La actualización no solapa solicitudes; antes de una recarga manual, cotización o registro se cancela la consulta de tarifas pendiente. No se consulta mientras la pestaña está oculta, mientras se confirma la operación ni después de registrar el envío. Al abandonar la ruta se liberan temporizadores, eventos y peticiones.

Si falla la consulta de tarifas, se muestra un error recuperable y se bloquea el cálculo/registro con estimaciones desactualizadas. Las consultas siguientes permiten recuperarse automáticamente; Reintentar conserva los campos. El cobro de un envío registrado permanece asociado a la respuesta del servidor y no se recalcula con tarifas posteriores.

La estimación usa enteros escalados BigInt para multiplicar importes y porcentajes: dos decimales monetarios, tres de peso y seis de tasa, según la precisión del esquema SQL. El redondeo positivo coincide con decimal.Round AwayFromZero del backend, evitando errores binarios de medio centavo. Precios, porcentajes, base de peso y límites siempre proceden de la API; las precisiones de almacenamiento no son tarifas fijas. El resultado definitivo continúa siendo el calculado y guardado por el servidor.

.gitattributes mantiene finales de línea LF para que el formato sea consistente también al cambiar de rama en Windows.

La ventana de actualización de cinco segundos fue aceptada expresamente por el usuario como criterio de cierre de HU-03. El desglose compartido muestra recargo e IVA con hasta cuatro decimales porcentuales, equivalentes a los seis decimales de los coeficientes SQL: por ejemplo, 1,2345% y 19,55%. Se omiten ceros finales innecesarios (19% y 1,5% mantienen su presentación habitual). Esta precisión se aplica a cotizaciones y a comprobantes de envíos registrados, manteniendo los importes monetarios a dos decimales.

## Sugerencias de datos del paquete

El formulario compartido completa datos al salir del campo de peso o de una medida. Si el peso está vacío y las tres medidas son válidas, sugiere un peso equivalente volumétrico. Si hay peso válido y **las tres medidas están vacías**, sugiere largo, ancho y alto iguales (cubo 1:1:1). Si ya existe cualquier medida, se conserva y no se completan las otras dos. Nunca se sobrescriben datos, incluso cuando un valor existente es inválido. El valor declarado se conserva.

El divisor `factorVolumetrico` procede de los parámetros SQL del backend; no hay factor fijo en Angular. Con campos en metros: `peso = largo × ancho × alto × 1 000 000 / factor` y `lado = raíz cúbica(peso × factor / 1 000 000)`. Las sugerencias se redondean a tres decimales, se identifican como aproximadas y pueden editarse. No estiman el peso físico real. El usuario debe revisar el paquete; siguen vigentes las restricciones de volumen y valor declarado y la validación final del servidor.

La actualización del formulario recalcula inmediatamente el desglose tanto en cotización pública como en registro de envíos. El autocompletado no envía solicitudes ni registra ventas. No actúa con controles deshabilitados, sin parámetro válido, con fuentes inválidas ni cuando el resultado redondeado es cero o queda fuera del rango de entrada. Tras registrar se mantiene el formulario bloqueado y el cobro histórico. Borrar o modificar los valores sugeridos retira su aviso; los datos pueden volver a sugerirse si se cumplen las condiciones de vacío.

El parámetro cambia mediante SQL y se recoge con el monitor existente cada cinco segundos, sin sobrescribir campos completos. Si se usa temporalmente un backend anterior que todavía no expone el factor, el ingreso manual y el cotizador siguen disponibles, pero no hay sugerencias hasta actualizar y reiniciar el backend.

## HU-04 · Remesa y factura imprimibles

El registro y los documentos forman un recorrido en la misma página: **Registrar envío → Guía / Remesa → Factura → Finalizar**. Antes de registrar solo está habilitado el primer paso. Tras confirmar el envío se muestra la guía real del servidor y se abre automáticamente la remesa; los pasos permiten consultar el registro, alternar entre documentos y volver a opciones ya completadas, con indicadores en grises. El registro queda bloqueado: al volver se muestran los datos persistidos en modo de consulta, sin campos editables. La feature `documents` ofrece las rutas protegidas `/envios/:guideNumber/remesa` y `/envios/:guideNumber/factura`. La navegación permanece dentro de Angular para conservar el JWT en memoria; las recargas completas siguen requiriendo iniciar sesión.

El servicio de la feature consume GET `/api/envios/{numeroGuia}/documentos` mediante shared/http. La remesa muestra guía, fecha, datos completos del remitente y destinatario, documento, ciudad/departamento, dirección, teléfono, peso, medidas, volumen y valor declarado. La factura muestra al **remitente** como titular y el cobro almacenado en CostosEnvios. No utiliza el borrador ni tarifas actuales para regenerar importes históricos; reutiliza el desglose monetario compartido con su precisión completa.

Cada vista permite revisar el documento y pulsar **Imprimir**, que abre el diálogo nativo del navegador; allí puede elegirse impresora o guardar como PDF. El formato A4 utiliza el tema en grises y el icono de la aplicación. Al imprimir se ocultan los pasos, la confirmación, el formulario de registro, la navegación, el pie y los botones mediante el modo printable del layout compartido; el servicio DocumentPrinter también es compartido. Tanto remesa como factura incluyen **Crear nuevo envío**. El último paso ofrece **Finalizar y registrar nuevo envío**. Solo estas acciones limpian el formulario y habilitan un registro nuevo; no eliminan ni modifican el envío anterior. La navegación entre pasos conserva el mismo documento cargado y no vuelve a registrar ventas ni recalcula costos.

La vista valida la guía, muestra errores recuperables para transporte/404/409, cancela consultas al cambiar de guía o abandonar la ruta y bloquea impresión mientras carga o falta un documento. Un envío histórico sin costo permite imprimir remesa; la factura informa que no existe liquidación histórica en vez de inventar valores. Un 401 conserva la redirección al login del interceptor existente. No se crean ventas al consultar o imprimir documentos.

No requiere nuevas variables de entorno ni migraciones. Reiniciar el backend actualizado para habilitar el endpoint; el frontend se ejecuta con los comandos habituales. Las pruebas de documents cubren guard, Bearer, flujo de cuatro pasos, navegación posterior al éxito, consulta sin edición, reinicio explícito desde documentos/finalización, conservación del registro ante errores de documentos, datos de ambas vistas, factura solo al remitente, precisión de tasas e importes, histórico sin costo, errores, reintento, cancelación e invocación del diálogo de impresión. La impresión física depende de la impresora seleccionada por el usuario.

## HU-05 · Reporte de ventas y reimpresión

La ruta protegida **/ventas**, disponible como **Reporte de ventas** en el encabezado de la sesión, muestra una vista independiente con el componente de tabla compartido. Columnas: **Número de guía (Remesa), Origen (Ciudad / Dirección), Destino (Ciudad / Dirección), Peso, Valor declarado y Acciones**. La tabla permite desplazamiento horizontal en pantallas estrechas y usa el tema en grises.

La feature `sales` contiene dominio, servicio, layouts y tests. Consulta GET `/api/reportes/ventas?pagina=1&tamanoPagina=20` por shared/http y transforma el contrato al modelo en inglés. Permite recorrer todas las ventas en páginas de 20, con la guía más reciente primero, total de registros y botón **Actualizar**. Conserva estados de carga, lista vacía y errores recuperables; cancela solicitudes obsoletas al actualizar, cambiar de página o salir. Los HTTP 401 conservan la redirección al login y el JWT permanece solo en memoria.

Cada fila ofrece **Imprimir Guía** e **Imprimir Factura**, que abren un **modal overlay** sobre la tabla con el documento de esa guía y un botón **Imprimir**. No se redirige al flujo de venta ni se cambia la URL `/ventas`. Al cerrar se conserva la página del reporte, sus filas y el foco en el botón que abrió el modal. Se puede cerrar con el botón Cerrar, Escape o el fondo exterior.

El modal y el flujo de venta utilizan el mismo **DocumentSheetComponent**, incluidos contactos, paquete, desglose, importes y estilos A4: no existen plantillas duplicadas de guía o factura. La feature documents administra la carga, los errores, el reintento y la cancelación de consultas; shared contiene el diálogo genérico y el servicio de impresión. Al imprimir se excluyen tabla, encabezado/pie de la aplicación, fondo y controles del modal. Las rutas protegidas directas de documentos de HU-04 permanecen disponibles.

Un histórico sin liquidación mantiene Imprimir Guía y muestra Imprimir Factura deshabilitado con su explicación; no se crean costos ficticios. Consultar el reporte o reimprimir no registra nuevas ventas ni recalcula importes históricos. Los datos se cargan al entrar o actualizar explícitamente; no se agregó un monitor periódico al reporte. Cerrar la vista previa conserva la página actual y no vuelve a consultar el reporte.

No incorpora nuevas variables de entorno ni cambios de esquema. Reiniciar el backend actualizado para habilitar `/api/reportes/ventas`; el frontend utiliza su comando habitual. Las pruebas integradas cubren tabla compartida, todas las columnas, formato de valores, paginación, actualización/cancelación, históricos, guard/Bearer/401 y el recorrido fila → modal → impresión → cierre sin navegación ni POST de ventas, además de igualdad del contenido con el flujo de venta.

## Decisiones arquitectónicas y justificación

- **Arquitectura modular por feature (DDD), Standalone Components e `inject()`:** cada capacidad (`quotation`, `login`, `shipments`, `documents`, `sales`) encapsula su `domain`, `services`, `layouts` y `tests`, consumiendo únicamente `shared/http` como punto único hacia la API. Los contratos de transporte conservan los nombres en español del backend y se mapean al entrar a cada feature hacia modelos internos en inglés con tipos explícitos.
- **Reactividad con Signals y aritmética decimal exacta con `BigInt`:** `signal()`, `computed()` y `effect()` controlan estado, validaciones, volumen, estimación reactiva y expiración de sesión. El cálculo preliminar usa enteros escalados `BigInt` con redondeo `AwayFromZero` para coincidir con el backend sin errores de punto flotante binario, manteniendo el principio de **cero confianza en el cliente**: toda confirmación y registro provienen del servidor.
- **JWT exclusivamente en memoria (`SessionStore`):** se evita persistir el token en `localStorage` o `sessionStorage` para reducir la exposición ante XSS. Como contrapartida consciente, recargar la página exige autenticarse nuevamente. El interceptor funcional adjunta `Bearer` únicamente al origen HTTPS configurado y nunca al endpoint de login ni a destinos externos.
- **Actualización periódica de parámetros cada 5 segundos y al recuperar foco:** `QuoteParametersMonitorService` detecta cambios realizados directamente en SQL Server sin recargar la página ni sobrescribir formularios en edición ni cobros históricos ya guardados. Esta estrategia de polling fue aceptada expresamente como criterio de cierre de HU-03.
- **Reutilización de `DocumentSheetComponent` y modal nativo compartido:** el flujo de venta (HU-04) y la reimpresión desde `/ventas` (HU-05) renderizan exactamente el mismo componente de remesa/factura y estilos A4, evitando plantillas duplicadas. El diálogo nativo compartido gestiona Escape, cierre por fondo, restauración de foco y exclusión de controles al imprimir.
