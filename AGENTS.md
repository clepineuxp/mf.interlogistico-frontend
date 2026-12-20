# Mandatory frontend rules

Leer este archivo antes de ejecutar comandos o modificar el proyecto. Si existe `../AGENTS.md`, leerlo también.

## Manejo de Git

- No hacer commits ni push sin una solicitud expresa del usuario. Autorizar un commit no autoriza un push.
- Hacer commits únicamente en ramas `feature/hu-XX-descripcion`, con nombre, contenido y mensaje acordes a la historia de usuario trabajada.
- No hacer commits directamente en `dev`, `main` u otras ramas de integración. La única excepción autorizada es el commit inicial en `dev` con la estructura del proyecto solicitado en esta sesión; no constituye autorización para futuros commits.
- Separar cambios de otras historias de usuario y conservarlos sin commit hasta recibir una solicitud expresa.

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
- Exactly two features: `quotation` (public home and quick estimates) and `login` (login, protected session and auth guard). Each owns `domain`, `services`, `layouts` and `tests`. Do not reintroduce the former `system` feature.
- Keep the quotation page public and the `Login` button in the shared header. Session routes require the functional auth guard. Attach JWT only to the configured backend origin; never attach it to the login endpoint or external URLs.
- Store the JWT only in memory with Signals. Do not persist it in localStorage/sessionStorage. Expiration and HTTP 401 clear the session; an outdated request must not erase a newer session. A full page reload requires signing in again.
- Use `signal`, `computed` and `effect` for real state: reactive quotation preview, stale result cleanup and session expiration. Prices, ranges, limits and taxes come from the public backend parameters endpoint, never constants in production Angular code. POST confirmation always uses the server result.
- Maintain `README.md` with requirements, .env, HTTPS setup, commands, architecture, implemented features and explicit pending functionality.
