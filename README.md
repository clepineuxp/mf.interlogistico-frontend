# MF.interlogistico-frontend · Estructura base

Proyecto Angular 22 standalone `MF.interlogistico-frontend`, con paquete npm privado `mf.interlogistico-frontend`. Leer `AGENTS.md` antes de trabajar.

## Configuracion y ejecucion

Requiere Node.js ^22.22.3, ^24.15.0 o ^26.0.0 y npm.

```powershell
npm ci
Copy-Item .env.example .env
npm start
```

Abrir `http://localhost:4200`. `.env` solo contiene el host publico HTTPS `API_HOST=https://localhost:7092`. La configuracion tipada se genera antes de iniciar, compilar o probar. No contiene secretos ni deshabilita validaciones de certificados.

## Arquitectura y estado

Hay dos features: `quotation` y `login`, con carpetas domain, services, layouts y tests. Las pantallas son estructuras sin calculo ni autenticacion. `shared/http` centraliza HTTPS; `shared/components` contiene controles genericos; `shared/layouts` aporta encabezado, navegacion y pie. El tema claro utiliza grises y #18191A. Icono.svg se usa como logo y favicon. Los identificadores son ingleses y los tipos explicitos, sin var ni any.

```powershell
npm run lint
npm run format:check
npm run test:coverage
npm run build
```

Las pruebas verifican rutas publicas, configuracion HTTPS, cliente HTTP y controles compartidos, con umbral de cobertura de 91%. La compilacion queda en `dist/MF.interlogistico-frontend/browser`.

Pendiente: autenticacion JWT HU-01, cotizacion, registro, ciudades, remesas, facturacion, reportes e impresion.
