import { z } from 'zod';

/**
 * Query string booleans arrive as text. `z.coerce.boolean()` treats any
 * non-empty string (including "false") as true, so parse explicitly.
 */
export const booleanParam = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return value;
}, z.boolean());

/**
 * A repeated query param (`?amenities=a&amenities=b`) parses to an array, but
 * a single one (`?amenities=a`) parses to a bare string. Normalize both.
 */
export const arrayParam = z.preprocess((value) => {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return value.length > 0 ? value.split(',').map(v => v.trim()).filter(Boolean) : [];
  return value;
}, z.array(z.string()));
