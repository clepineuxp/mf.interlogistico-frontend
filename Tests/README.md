# Pruebas de la estructura

`npm run test:coverage` ejecuta Vitest con Angular y exige al menos 91% de sentencias, ramas, funciones y lineas. Se incluye todo src/app salvo pruebas y constantes generadas, sin excluir logica.

- `routing.spec.ts`: entrada publica, estructura de login y redireccion de rutas desconocidas.
- `api-client.spec.ts`: configuracion HTTPS, GET/POST y rechazo de otros origenes.
- `shared-components.spec.ts`: botones, labels y tablas genericas.

Pendiente: pruebas de autenticacion y de operaciones logisticas al implementar sus historias.
