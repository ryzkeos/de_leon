export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', fields = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const API_BASE = '';
const TIMEOUT_MS = 15000;
let unauthorized_handler = null;

export const on_unauthorized = (handler) => {
  unauthorized_handler = handler;
};

export async function api(method, path, { body, headers = {}, signal, quiet_unauthorized = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

  const is_raw = body instanceof Blob || body instanceof ArrayBuffer;
  const init = {
    method,
    credentials: 'include',
    signal: controller.signal,
    headers: { ...(body !== undefined && !is_raw ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body === undefined ? undefined : is_raw ? body : JSON.stringify(body)
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch (error) {
    if (signal?.aborted) throw error;
    const timed_out = controller.signal.aborted;
    throw new ApiError(
      timed_out ? 'The server took too long to answer. Try again.' : 'The server cannot be reached. Check your connection and try again.',
      { code: timed_out ? 'timeout' : 'network' }
    );
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = data?.error;
    if (response.status === 401 && !quiet_unauthorized && unauthorized_handler) unauthorized_handler();
    throw new ApiError(error?.message || 'Something went wrong. Try again.', {
      status: response.status,
      code: error?.code || 'error',
      fields: error?.fields || null
    });
  }
  return data;
}
