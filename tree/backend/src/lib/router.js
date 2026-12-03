const routes = [];

export function route(method, pattern, handler, options = {}) {
  const keys = [];
  const source = pattern.replace(/:([a-z_]+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  routes.push({ method, regex: new RegExp(`^${source}$`), keys, handler, auth: options.auth !== false, admin: options.admin === true });
}

export function find_route(method, pathname) {
  let path_matched = false;
  for (const entry of routes) {
    const match = entry.regex.exec(pathname);
    if (!match) continue;
    path_matched = true;
    if (entry.method !== method) continue;
    const params = {};
    entry.keys.forEach((key, index) => {
      params[key] = decodeURIComponent(match[index + 1]);
    });
    return { entry, params };
  }
  return { entry: null, params: null, path_matched };
}
