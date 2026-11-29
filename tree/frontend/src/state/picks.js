import { create_pick, delete_pick, fetch_picks } from '../services/picks_api.js';
import { create_store } from './store.js';

export const picks = create_store({ status: 'idle', items: [], error: null });

export async function load_picks() {
  picks.set({ status: 'loading', error: null });
  try {
    const items = await fetch_picks();
    picks.set({ status: 'ready', items, error: null });
  } catch (error) {
    picks.set({ status: 'error', error: error.message });
    throw error;
  }
}

export function reset_picks() {
  picks.set({ status: 'idle', items: [], error: null });
}

export async function add_pick(player_id) {
  const item = await create_pick(player_id);
  picks.set((state) => ({ ...state, items: [...state.items, item] }));
  return item;
}

export async function remove_pick(player_id) {
  await delete_pick(player_id);
  picks.set((state) => ({ ...state, items: state.items.filter((item) => item.player_id !== player_id) }));
}

export const has_pick = (player_id) => picks.get().items.some((item) => item.player_id === player_id);
export const count_for_role = (role_id) => picks.get().items.filter((item) => item.role_id === role_id).length;
