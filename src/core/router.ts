// Hash-based routing: works on GitHub Pages sub-paths and offline without server rewrites.
export const ROUTES = ['library', 'player', 'lyrics', 'saved', 'settings'] as const;
export type Route = (typeof ROUTES)[number];

export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'library';
}

export function href(route: Route): string {
  return route === 'library' ? '#/' : `#/${route}`;
}

/** Query value from a hash like `#/player?id=abc`, or null. */
export function routeParam(hash: string, key: string): string | null {
  const q = hash.indexOf('?');
  return q < 0 ? null : new URLSearchParams(hash.slice(q + 1)).get(key);
}
