import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { EntityCard } from '../components/entity_card';
import { FormModal } from '../components/form_modal';
import { PlusIcon } from '../components/icons';
import { MatchRow } from '../components/match_row';
import { PageHead } from '../components/page_head';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { StandingsTable } from '../components/standings_table';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { match_fields, match_initial, match_payload, sport_fields, sport_initial, sport_payload, team_fields, team_initial, team_payload } from '../lib/forms';
import { plural } from '../lib/format';
import type { Match, TeamListItem } from '../lib/types';

type Dialog = { kind: 'team'; team: TeamListItem | null } | { kind: 'match'; match: Match | null } | { kind: 'sport' } | null;

export function SportPage() {
  const { sport_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_sport(sport_id), [sport_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.sport.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <DetailSkeleton />
          <CardGridSkeleton />
        </>
      }
    >
      {({ sport, teams, standings, matches }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'sport' })}>
              Edit Sport
            </button>
            <button type="button" className="button" disabled={teams.length < 2} onClick={() => set_dialog({ kind: 'match', match: null })}>
              <PlusIcon />
              Add Match
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'team', team: null })}>
              <PlusIcon />
              Add Team
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail levels={[{ label: 'Sports', to: '/browse' }, { label: sport.name }]} />
            <PageHead title={sport.name} subtitle={sport.description || 'Pick a team to see its players and results.'} image_url={sport.image_url} actions={actions} />

            <section className="section" aria-labelledby="teams_heading">
              <h2 id="teams_heading" className="section_title">
                Teams
              </h2>
              {teams.length === 0 ? (
                <EmptyState title="No Teams Yet" message={is_admin ? 'Add the first team for this sport.' : 'No teams have been added yet.'} />
              ) : (
                <ul className="card_grid">
                  {teams.map((team) => (
                    <li key={team.id}>
                      <EntityCard
                        to={`/teams/${team.id}`}
                        title={team.name}
                        subtitle={team.city || undefined}
                        meta={plural(team.player_count, 'player')}
                        image_url={team.image_url}
                        with_media
                        is_busy={is_busy}
                        on_edit={is_admin ? () => set_dialog({ kind: 'team', team }) : undefined}
                        on_delete={
                          is_admin
                            ? () =>
                                request_delete({
                                  resource: 'teams',
                                  id: team.id,
                                  title: 'Delete Team',
                                  message: `Delete "${team.name}" with its players and matches? This cannot be undone.`,
                                  success: 'Team Deleted',
                                })
                            : undefined
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {standings.length > 0 && (
              <section className="section" aria-labelledby="standings_heading">
                <h2 id="standings_heading" className="section_title">
                  Standings
                </h2>
                <StandingsTable rows={standings} />
              </section>
            )}

            <section className="section" aria-labelledby="matches_heading">
              <h2 id="matches_heading" className="section_title">
                Recent Matches
              </h2>
              {matches.length === 0 ? (
                <EmptyState title="No Matches Yet" message="No matches have been added for this sport." />
              ) : (
                <ul className="match_list">
                  {matches.map((match) => (
                    <MatchRow
                      key={match.id}
                      match={match}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'match', match }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              request_delete({
                                resource: 'matches',
                                id: match.id,
                                title: 'Delete Match',
                                message: `Delete the match ${match.home_team_name} versus ${match.away_team_name}?`,
                                success: 'Match Deleted',
                              })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            {dialog?.kind === 'sport' && (
              <FormModal
                title="Edit Sport"
                fields={sport_fields}
                initial={sport_initial(sport)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('sports', sport.id, sport_payload(values));
                  notify('Sport Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'team' && (
              <FormModal
                title={dialog.team ? 'Edit Team' : 'Add Team'}
                fields={team_fields}
                initial={team_initial(dialog.team)}
                submit_label={dialog.team ? 'Save Changes' : 'Add Team'}
                on_submit={async (values) => {
                  await api.save('teams', dialog.team?.id ?? null, team_payload(values, sport.id));
                  notify(dialog.team ? 'Team Updated' : 'Team Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'match' && (
              <FormModal
                title={dialog.match ? 'Edit Match' : 'Add Match'}
                fields={match_fields(teams)}
                initial={match_initial(dialog.match, teams[0]?.id ?? '', teams)}
                submit_label={dialog.match ? 'Save Changes' : 'Add Match'}
                on_submit={async (values) => {
                  await api.save('matches', dialog.match?.id ?? null, match_payload(values, sport.id));
                  notify(dialog.match ? 'Match Updated' : 'Match Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
