import { h, text } from '../shared/dom.js';
import { format_number } from '../shared/format.js';
import { load_picks, picks, remove_pick } from '../state/picks.js';
import { set_title } from '../router.js';
import { page_head, section_head } from '../components/common/page_head.js';
import { button } from '../components/common/button.js';
import { confirm_dialog } from '../components/common/modal.js';
import { toast } from '../components/common/toast.js';
import { async_view } from '../components/common/async_view.js';
import { empty_state, skeleton } from '../components/common/states.js';
import { table_wrapper } from '../components/common/table_wrapper.js';

function cell(value, { align } = {}) {
  const shown = value === null || value === undefined || value === '' ? 'Not Set' : String(value);
  return h('td', { 'data-align': align }, h('span', { class: 'cell_text', title: shown }, shown));
}

function stat_card(label, value) {
  return h('div', { class: 'stat_card' }, h('span', { class: 'stat_card_label' }, text(label)), h('span', { class: 'stat_card_value' }, format_number(value)));
}

function roster_table(items) {
  const heads = [
    ['Player', 'left'],
    ['Sport', null],
    ['Division', null],
    ['Role', null],
    ['Key Stats', 'left'],
    ['School', 'left'],
    ['Actions', null]
  ];
  const head = h('tr', null, ...heads.map(([label, align]) => h('th', { scope: 'col', 'data-align': align }, text(label))));
  const rows = items.map((item) => {
    const remove = button({ label: `Remove ${item.name}`, icon: 'trash', variant: 'ghost', icon_only: true, class: 'btn_danger_text' });
    remove.addEventListener('click', async () => {
      const confirmed = await confirm_dialog({ title: 'Remove Player', message: `${item.name} will leave your delegation.`, confirm_label: 'Remove Player', danger: true });
      if (!confirmed) return;
      try {
        await remove_pick(item.player_id);
        toast(`${item.name} was removed from your delegation.`);
      } catch (error) {
        toast(error.message, 'error');
      }
    });
    return h(
      'tr',
      null,
      cell(item.name, { align: 'left' }),
      cell(text(item.sport)),
      cell(item.division),
      cell(text(item.role)),
      cell(item.headline.map((stat) => `${stat.value} ${stat.short}`).join(', '), { align: 'left' }),
      cell(item.school, { align: 'left' }),
      h('td', null, h('div', { class: 'cell_actions' }, remove))
    );
  });
  return table_wrapper({ label: 'Delegation roster', table: h('table', { class: 'data_table' }, h('thead', null, head), h('tbody', null, ...rows)) });
}

export function mount_delegation_page(container) {
  set_title('Delegation');
  const stats = h('div', { class: 'stat_row' });
  const body = h('div', { class: 'roster_body' });
  const note = h('span', null);
  let ready = false;

  const open_tree = () => button({ label: 'Open Tree', icon: 'tree', variant: 'primary', href: '/' });

  function show(items) {
    const sports = new Set(items.map((item) => item.sport_id)).size;
    const roles = new Set(items.map((item) => item.role_id)).size;
    stats.replaceChildren(stat_card('Players Picked', items.length), stat_card('Sports Covered', sports), stat_card('Roles Covered', roles));
    note.textContent = text(items.length === 1 ? '1 player' : `${items.length} players`);
    return items.length === 0
      ? empty_state({ icon: 'clipboard', title: 'No Players Yet', body: 'Open the tree and add players to build your delegation.', action: open_tree() })
      : roster_table(items);
  }

  const view = async_view(body, {
    loader: async () => {
      await load_picks();
      return picks.get().items;
    },
    render_loading: () => h('div', { class: 'skeleton_lines', role: 'status', 'aria-label': 'Loading the roster' }, skeleton(), skeleton(), skeleton(), skeleton('skeleton_short')),
    render: (items) => {
      ready = true;
      return show(items);
    }
  });

  const stop = picks.subscribe((state) => {
    if (ready && state.status === 'ready') body.replaceChildren(show(state.items));
  });

  container.replaceChildren(
    h(
      'div',
      { class: 'page_stack' },
      page_head({ title: 'Delegation', subtitle: 'Review the players you picked for the IT Olympics.', actions: button({ label: 'Open Tree', icon: 'tree', variant: 'secondary', href: '/' }) }),
      stats,
      h('section', { class: 'card', 'aria-label': 'Roster' }, section_head({ title: 'Roster', note }), body)
    )
  );
  stats.replaceChildren(stat_card('Players Picked', 0), stat_card('Sports Covered', 0), stat_card('Roles Covered', 0));
  return () => {
    view.destroy();
    stop();
  };
}
