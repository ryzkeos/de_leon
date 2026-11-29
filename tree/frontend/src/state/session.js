import { api, ApiError, on_unauthorized } from '../services/api.js';
import { create_store } from './store.js';

export const session = create_store({ status: 'loading', user: null });

export async function load_session() {
  try {
    const data = await api('GET', '/api/auth/me', { quiet_unauthorized: true });
    session.set({ status: 'ready', user: data.user });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'network') {
      session.set({ status: 'offline', user: null });
      return;
    }
    session.set({ status: 'ready', user: null });
  }
}

export async function login(values) {
  const data = await api('POST', '/api/auth/login', { body: values, quiet_unauthorized: true });
  session.set({ status: 'ready', user: data.user });
}

export async function register(values) {
  const data = await api('POST', '/api/auth/register', { body: values, quiet_unauthorized: true });
  session.set({ status: 'ready', user: data.user });
}

export async function logout() {
  try {
    await api('POST', '/api/auth/logout', { quiet_unauthorized: true });
  } finally {
    session.set({ status: 'ready', user: null });
  }
}

export const set_user = (user) => session.set((state) => ({ ...state, user }));

on_unauthorized(() => {
  if (session.get().user) session.set({ status: 'ready', user: null });
});
