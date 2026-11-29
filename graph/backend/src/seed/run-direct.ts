import { pathToFileURL } from 'node:url';

/**
 * Returns true when the module that calls this helper is the script
 * Node/tsx was launched with. Pass the caller's own `import.meta.url`.
 *
 * Lets each seed module double as a standalone CLI entry:
 *   if (isDirectRun(import.meta.url)) { ... }
 */
export function isDirectRun(selfUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return selfUrl === pathToFileURL(entry).href;
  } catch {
    return false;
  }
}
