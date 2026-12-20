import { readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { normalizeApiHost } from '../src/app/configuration/api-host.ts';

const values: Record<string, string> = parseEnv(
  readFileSync(new URL('../.env', import.meta.url), 'utf8'),
);
const host: string = normalizeApiHost(values['API_HOST'] ?? '');
const output: string = `// Generated from .env. Do not edit or store secrets here.\nexport const environment: Readonly<{ apiHost: string }> = { apiHost: ${JSON.stringify(host)} };\n`;
writeFileSync(
  new URL('../src/app/configuration/environment.generated.ts', import.meta.url),
  output,
);
