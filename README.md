# MF.interlogistico-frontend · Cotizador y login

Proyecto Angular `MF.interlogistico-frontend` (paquete npm privado `mf.interlogistico-frontend`) en Angular 22 con exactamente dos features: `quotation` y `login`. La portada publica conserva la estructura de la feature de cotizacion, cuyo calculo esta pendiente; el encabezado compartido incluye el botón **Login**. Leer `AGENTS.md` antes de trabajar en el repositorio.

## Ejecutar

Requisitos: Node.js `^22.22.3`, `^24.15.0` o `^26.0.0`, npm y el backend .NET en HTTPS. Trabajar en `C:\Users\clepi\Proyectos\Interrapidisimo\frontend`.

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

El backend aplica la migracion de usuarios y carga el usuario de prueba de forma idempotente durante desarrollo. Sin backend, el login muestra un error recuperable.

## Configuración

La única configuración pública de `.env` es:

```dotenv
API_HOST=https://localhost:7092
```

Debe ser un origen HTTPS sin credenciales, ruta, consulta o fragmento. Los comandos de inicio, compilación y pruebas generan `configuration/environment.generated.ts`; reiniciar el comando si cambia `.env`. Ambos archivos están ignorados por Git. El host se incorpora al JavaScript público y nunca debe contener secretos. El certificado HTTPS del backend debe ser de confianza; no se deshabilitan validaciones en el navegador.

## Features y rutas

| Feature     | Ruta      | Comportamiento                                       |
| ----------- | --------- | ---------------------------------------------------- |
| `quotation` | `/`       | Portada publica; cotizacion pendiente de implementar |
| `login`     | `/login`  | Formulario de autenticación JWT                      |
| `login`     | `/sesion` | Consulta de sesión protegida por guard funcional     |

Las rutas desconocidas redirigen al cotizador. La portada no requiere sesion; la cotizacion se incorporara en una historia posterior. Tras autenticarse vuelve a la portada o a la ruta interna que intentaba abrir; se rechazan destinos externos. El encabezado muestra el usuario conectado, acceso a su sesión y cierre de sesión.

```text
src/app/
  features/
    quotation/
      domain/  services/  layouts/  tests/
    login/
      domain/  services/  layouts/  tests/
  shared/
    auth/                 # Estado compartido, sin depender de una feature
    http/                 # Cliente HTTPS, interceptor y mensajes de error
    components/           # Button, label, input, field y table
    layouts/              # Encabezado, navegación y pie compartidos
  configuration/
    theme/_tokens.scss
Tests/
  fixtures/  vitest.config.ts  pruebas compartidas y de rutas
```

Los identificadores y modelos propios del frontend están en inglés. Los contratos de transporte conservan los campos en español que entrega la API y se transforman al entrar en cada feature. Todas las variables, propiedades y parámetros tienen tipos explícitos; ESLint impide `var` y `any` explícito.

## Login y sesión

El formulario de login está centrado en una sola columna y permite volver al cotizador público mediante el enlace situado debajo.

Se consume `POST /api/autenticacion/iniciar-sesion` y `GET /api/autenticacion/sesion` por el cliente de `shared/http`.

Credenciales públicas de la prueba técnica:

- Usuario: `operador.prueba`
- Contraseña: `PruebaLogistica!2026`

El JWT y la identidad se mantienen únicamente en memoria mediante Signals; no se guardan en localStorage ni sessionStorage. Recargar la página requiere iniciar sesión otra vez. La expiración limpia la sesión, y la vista protegida vuelve al login. La contraseña del formulario se limpia después de autenticar.

El interceptor funcional añade Bearer únicamente al origen configurado y nunca al endpoint de login ni a destinos externos. Un 401 de una operación protegida limpia el estado y redirige al login conservando la ruta de retorno, incluso si la petición salió sin token o este expiró antes de enviarse. Los errores del login, `GET /api/estado`, `GET /api/cotizaciones/parametros` y `POST /api/cotizaciones` se muestran en su vista sin redirigir ni cerrar una sesión activa; el cotizador sigue siendo público. Las excepciones públicas se identifican por operación, sin extenderse a futuras consultas de cotizaciones. Una solicitud antigua, incluso si salió anónima, no elimina una sesión más reciente. El guard protege `/sesion`; la autorización definitiva continúa en el backend.

El formulario muestra validaciones, errores de credenciales, problemas de conexión y límite de intentos. Permite mostrar/ocultar la contraseña, evita envíos duplicados y cancela la petición al abandonar la vista. Cerrar sesión borra el estado local; revocación de JWT y refresh tokens corresponden a una etapa posterior.

## Tema y componentes compartidos

La marca visible es **Inter - Logistica**. El archivo `public/Icono.svg`, copiado del `Icono.svg` compartido en la raíz de los proyectos, se utiliza sin modificaciones como logo del encabezado y favicon. El título principal de la portada es **Simula tu envio**.

`configuration/theme/_tokens.scss` define la paleta: modo claro, escala de grises y color base `#18191A`. Los estilos comunes de controles se centralizan en `styles.scss`.

Los botones admiten tipo nativo y variantes primaria, secundaria e invertida. Inputs, labels y campos con mensajes de validación mantienen semántica HTML, navegación por teclado y asociaciones accesibles. La tabla compartida sigue disponible para los futuros reportes. El layout adapta las pantallas a escritorio y móvil.

## Verificación

```powershell
npm run lint
npm run format:check
npm run test:coverage
npm run build
```

Vitest se ejecuta con el builder oficial de Angular. Se exige al menos 91% de sentencias, ramas, funciones y líneas. La cobertura incluye todo `src/app` salvo pruebas y constantes generadas; el bootstrap del navegador queda fuera de ese alcance. Reportes en `coverage/`. Cada feature mantiene sus pruebas y `Tests` contiene las compartidas.

La compilación de producción queda en `dist/MF.interlogistico-frontend/browser`. Configurar el servidor estático para que las rutas de la SPA se resuelvan con `index.html`.

Pendiente: cotizacion publica, registro definitivo de envíos, catálogo de ciudades, remesas, facturación, reportes e impresión. Referencias: [interceptores funcionales](https://angular.dev/guide/http/interceptors) y [guards de Angular](https://angular.dev/guide/routing/route-guards).
