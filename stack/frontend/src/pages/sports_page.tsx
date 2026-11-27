import { useState } from 'react';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { PageHead } from '../components/page_head';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { sport_fields, sport_initial, sport_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { SportListItem } from '../lib/types';

export function SportsPage() {
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.list_sports(), []);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<{ sport: SportListItem | null } | null>(null);
  use_document_title('Sports');

  const add_button = is_admin ? (
    <button type="button" className="button button_primary" onClick={() => set_dialog({ sport: null })}>
      <PlusIcon />
      Add Sport
    </button>
  ) : undefined;

  return (
    <>
      <StackTrail levels={[{ label: 'Sports' }]} />
      <PageHead title="Sports" subtitle="Pick a sport to see its teams, standings and matches." actions={add_button} />
      <AsyncView state={state} skeleton={<CardGridSkeleton />}>
        {(sports) =>
          sports.length === 0 ? (
            <EmptyState
              title="No Sports Yet"
              message={is_admin ? 'Add the first sport to get started.' : 'Nothing has been added yet. Please check back later.'}
              action={add_button}
            />
          ) : (
            <ul className="card_grid">
              {sports.map((sport) => (
                <li key={sport.id}>
                  <EntityCard
                    to={`/sports/${sport.id}`}
                    title={sport.name}
                    text={sport.description}
                    meta={`${plural(sport.team_count, 'team')} · ${plural(sport.player_count, 'player')}`}
                    image_url={sport.image_url}
                    with_media
                    is_busy={is_busy}
                    on_edit={is_admin ? () => set_dialog({ sport }) : undefined}
                    on_delete={
                      is_admin
                        ? () =>
                            request_delete({
                              resource: 'sports',
                              id: sport.id,
                              title: 'Delete Sport',
                              message: `Delete "${sport.name}" with all of its teams, players and matches? This cannot be undone.`,
                              success: 'Sport Deleted',
                            })
                        : undefined
                    }
                  />
                </li>
              ))}
            </ul>
          )
        }
      </AsyncView>
      {dialog && (
        <FormModal
          title={dialog.sport ? 'Edit Sport' : 'Add Sport'}
          fields={sport_fields}
          initial={sport_initial(dialog.sport)}
          submit_label={dialog.sport ? 'Save Changes' : 'Add Sport'}
          on_submit={async (values) => {
            await api.save('sports', dialog.sport?.id ?? null, sport_payload(values));
            notify(dialog.sport ? 'Sport Updated' : 'Sport Added', 'success');
            state.reload();
          }}
          on_close={() => set_dialog(null)}
        />
      )}
    </>
  );
}
