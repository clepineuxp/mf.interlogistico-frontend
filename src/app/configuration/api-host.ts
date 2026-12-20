export function normalizeApiHost(value: string): string {
  const host: URL = new URL(value);
  if (
    host.protocol !== 'https:' ||
    host.username !== '' ||
    host.password !== '' ||
    host.pathname !== '/' ||
    host.search !== '' ||
    host.hash !== ''
  ) {
    throw new Error(
      'API_HOST must be an HTTPS origin without credentials, path, query or fragment.',
    );
  }
  return host.origin;
}
