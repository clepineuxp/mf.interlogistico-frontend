# Mandatory frontend rules

Leer este archivo antes de ejecutar comandos o modificar el proyecto. Si existe `../AGENTS.md`, leerlo también.

## Manejo de Git

- No hacer commits ni push sin una solicitud expresa del usuario. Autorizar un commit no autoriza un push.
- Hacer commits únicamente en ramas `feature/hu-XX-descripcion`, con nombre, contenido y mensaje acordes a la historia de usuario trabajada.
- No hacer commits directamente en `dev`, `main` u otras ramas de integración. La única excepción autorizada es el commit inicial en `dev` con la estructura del proyecto solicitado en esta sesión; no constituye autorización para futuros commits.
- Separar cambios de otras historias de usuario y conservarlos sin commit hasta recibir una solicitud expresa.
- Crear las ramas feature desde dev actualizado. Antes de iniciar una HU, comprobar que dev sea ancestro de la feature; no partir directamente de otra feature pendiente de integrar.

- Angular 22+, standalone components, strict TypeScript, idiomatic `inject()` and Signals for reactive state.
- El proyecto Angular se llama `MF.interlogistico-frontend`; su paquete npm privado usa `mf.interlogistico-frontend` en minúsculas. Conservar la marca visible Inter - Logistica.
- Feature based architecture: each feature owns its `domain`, `services`, `layouts` and `tests`. Keep unit tests in the feature tests directory, and cross cutting tests under `Tests`.
- Use English for all custom identifiers: variables, parameters, classes, methods, components and folders. Visible UI text may be Spanish.
- Never use `var` or implicit `any`. All variables (including const), fields and parameters must have explicit types. Keep the ESLint rules enforcing this requirement.
- `shared/http` is the single HTTP entry point for backend endpoints. Features use the shared client; do not inject HttpClient directly into features.
- `shared/layouts` contains reusable layouts; `shared/components` contains generic buttons, labels and tables. Build feature layouts with these shared components so that global design changes propagate consistently.
- `configuration/theme` defines the system palette and global theme. Light mode, grayscale, digital black `#18191A` for the primary color, buttons and headers. Other hues only for alerts/popups and semantic feedback when needed.
- Root `.env` has one public setting: `API_HOST`, the HTTPS backend host. It is build time configuration, never a place for secrets. Keep `.env.example` and generate the typed configuration before serve/build/test.
- Shared HTTP must reject insecure hosts. For local development trust the .NET HTTPS development certificate; do not disable certificate validation.
- `Tests` holds shared/integration tests and coverage thresholds; Angular test discovery and coverage inclusion live in `angular.json`. Every feature owns its tests. Enforce >= 91% for statements, branches, functions and lines; do not exclude application logic to inflate coverage. The report covers all `src/app` code, excluding generated public constants and tests; the bootstrap in `src/main.ts` is outside that scope.
- Features: `quotation` (public home and quick estimates) and `login` (login, protected session and auth guard) and `shipments` (protected shipment registration and city catalog), plus `documents` (protected waybill and sender invoice print views). Each owns `domain`, `services`, `layouts` and `tests`. Do not reintroduce the former `system` feature.
- Keep the quotation page public and the `Login` button in the shared header. Session routes require the functional auth guard. Attach JWT only to the configured backend origin; never attach it to the login endpoint or external URLs.
- Store the JWT only in memory with Signals. Do not persist it in localStorage/sessionStorage. Expiration and HTTP 401 clear the session; an outdated request must not erase a newer session. A full page reload requires signing in again.
- Use `signal`, `computed` and `effect` for real state: reactive quotation preview, stale result cleanup and session expiration. Prices, ranges, limits and taxes come from the public backend parameters endpoint, never constants in production Angular code. POST confirmation always uses the server result.
- Maintain `README.md` with requirements, .env, HTTPS setup, commands, architecture, implemented features and explicit pending functionality.

- HU-02: /envios/nuevo requires authGuard. Keep shipping contracts, validation, services, layouts and tests inside shipments, using shared HTTP and controls. By explicit user request, registration now includes a partial HU-04 advancement: a server/database-generated guide number starting at 1000001 and an immutable confirmed billing breakdown. The GUID remains a technical ID; the document workflow is implemented by HU-04 below.
- Validate CC/CE/NIT as digits and Passport as ASCII alphanumeric, names as Unicode letters with accents and ñ, phone as digits, package numbers as positive decimals (3 decimal places) and declared value as an integer. Revalidate everything in the backend. Cities and package limits come from the backend; never hardcode them in Angular.

- HU-02 refined UX: city inputs are searchable catalog selectors. Reuse package validators, form, quotation calculation and breakdown from shared in both quotation and shipments. Keep a single expanded registration section, completion indicators in grayscale, and reveal/focus the first incomplete section on submission. Show the estimate before the registration action on mobile.

- After successful registration, collapse and lock all three steps, disable the form and keep their completion indicators. Display the actual server guide number in the success banner and the stored billing breakdown. Only Register another shipment resets/unlocks the form. Never clear successful registration on draft changes, fabricate a guide or recalculate the historical receipt from current tariffs. Document this partial HU-04 advancement in the next expressly requested commit.

- HU-03: el monitor compartido actualiza parámetros cada cinco segundos con la página visible y al recuperar foco/visibilidad. Cancelar consultas antes de operaciones manuales y al salir; pausar durante confirmación y después de registrar. No sobrescribir formularios ni liquidaciones históricas. Ante errores de tarifas, bloquear estimaciones desactualizadas y permitir recuperación.
- La estimación monetaria usa enteros escalados con precisiones del esquema SQL y redondeo positivo compatible con decimal.Round AwayFromZero. No introducir tarifas fijas. Mantener finales LF con .gitattributes.

- Cierre de HU-03: el usuario aceptó expresamente la actualización cada cinco segundos. Mostrar recargo e IVA con hasta cuatro decimales porcentuales, conservando los coeficientes SQL de seis decimales sin ceros finales innecesarios. Cubrir en Tests tanto cotizaciones como cobros registrados con tasas habituales, de máxima precisión, mínimas y límites.

- Package suggestions: on blur, fill empty weight from three valid dimensions, or all three empty dimensions from valid weight using equal sides (1:1:1). Use only the backend volumetricFactor divisor in cm³/kg; convert meter inputs and round to three decimals. Never overwrite nonempty values, partially filled dimensions or disabled controls. Show editable approximate values, preserve validation and authoritative billing, and share this behavior between quotation and shipments. Missing/invalid factor means manual input only.

- HU-04: documents owns its domain, services, layouts and tests. Expose guarded /envios/:guideNumber/remesa and /envios/:guideNumber/factura; actions after registration use only the confirmed server guide. Read documents via shared/http and render server-stored costs, always billing the sender. Never reconstruct invoices from the current form or current tariffs. Historical records without costs allow a waybill but no fabricated invoice. Use the shared printable layout, buttons, billing summary and DocumentPrinter; print A4 without navigation/actions/footer, cancel stale queries and handle loading/errors/401. Keep token only in memory and navigate within the SPA. HU-04 work must remain uncommitted until expressly requested; never push without request.

- HU-04 refined flow: keep registration, waybill, invoice and finish in a single SPA step workflow, using shared WorkflowSteps and the documents completion component. After server confirmation open the waybill automatically; registered data is read-only when returning to registration. Switching completed steps must preserve the same persisted guide and billing, with no POST or tariff refresh. Both documents offer Create new shipment; finish also offers Finish and register new shipment. Only an explicit new-shipment action clears/unlocks the form. A document-query failure must preserve the successful registration and allow retry without registering again. Hide all workflow controls and the retained registration form when printing.
