// Hash-based routing: works on GitHub Pages sub-paths and offline without server rewrites.
export const ROUTES = ['library', 'player', 'lyrics', 'word', 'saved'] as const;
export type Route = (typeof ROUTES)[number];

export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'library';
}

export function href(route: Route): string {
  return route === 'library' ? '#/' : `#/${route}`;
}
