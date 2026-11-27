import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { EmptyState } from '../components/empty_state';
import { FormModal } from '../components/form_modal';
import { EditIcon, PlusIcon } from '../components/icons';
import { MatchRow } from '../components/match_row';
import { PageHead } from '../components/page_head';
import { PlayerRow } from '../components/player_row';
import { StackTrail } from '../components/stack_trail';
import { CardGridSkeleton, DetailSkeleton } from '../components/skeleton';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { match_fields, match_initial, match_payload, player_fields, player_initial, player_payload, team_fields, team_initial, team_payload } from '../lib/forms';
import { format_text } from '../lib/text_case';
import type { Match, Player } from '../lib/types';

type Dialog = { kind: 'player'; player: Player | null } | { kind: 'match'; match: Match | null } | { kind: 'team' } | null;

export function TeamPage() {
  const { team_id = '' } = useParams();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_team(team_id), [team_id]);
  const { request_delete, is_busy } = use_delete(state.reload);
  const [dialog, set_dialog] = useState<Dialog>(null);
  use_document_title(state.data?.team.name ?? null);

  return (
    <AsyncView
      state={state}
      skeleton={
        <>
          <DetailSkeleton />
          <CardGridSkeleton count={3} />
        </>
      }
    >
      {({ team, sport, teams, players, matches }) => {
        const facts = [team.city, team.venue, team.founded_year ? `Founded ${team.founded_year}` : ''].filter(Boolean).join(' · ');
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_dialog({ kind: 'team' })}>
              <EditIcon />
              Edit Team
            </button>
            <button type="button" className="button" disabled={teams.length < 2} onClick={() => set_dialog({ kind: 'match', match: null })}>
              <PlusIcon />
              Add Match
            </button>
            <button type="button" className="button button_primary" onClick={() => set_dialog({ kind: 'player', player: null })}>
              <PlusIcon />
              Add Player
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Sports', to: '/browse' },
                { label: sport.name, to: `/sports/${sport.id}` },
                { label: team.name },
              ]}
            />
            <PageHead title={team.name} subtitle={facts || undefined} image_url={team.image_url} actions={actions} />
            {team.description && <div className="text_block"><p>{format_text(team.description)}</p></div>}

            <section className="section" aria-labelledby="players_heading">
              <h2 id="players_heading" className="section_title">
                Players
              </h2>
              {players.length === 0 ? (
                <EmptyState title="No Players Yet" message={is_admin ? 'Add the first player to this team.' : 'No players have been added yet.'} />
              ) : (
                <ul className="player_list">
                  {players.map((player) => (
                    <PlayerRow
                      key={player.id}
                      player={player}
                      is_busy={is_busy}
                      on_edit={is_admin ? () => set_dialog({ kind: 'player', player }) : undefined}
                      on_delete={
                        is_admin
                          ? () =>
                              request_delete({
                                resource: 'players',
                                id: player.id,
                                title: 'Delete Player',
                                message: `Delete "${player.name}"? This cannot be undone.`,
                                success: 'Player Deleted',
                              })
                          : undefined
                      }
                    />
                  ))}
                </ul>
              )}
            </section>

            <section className="section" aria-labelledby="matches_heading">
              <h2 id="matches_heading" className="section_title">
                Matches
              </h2>
              {matches.length === 0 ? (
                <EmptyState title="No Matches Yet" message="This team has no matches listed." />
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

            {dialog?.kind === 'team' && (
              <FormModal
                title="Edit Team"
                fields={team_fields}
                initial={team_initial(team)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('teams', team.id, team_payload(values, sport.id));
                  notify('Team Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'player' && (
              <FormModal
                title={dialog.player ? 'Edit Player' : 'Add Player'}
                fields={player_fields(teams)}
                initial={player_initial(dialog.player, team.id)}
                submit_label={dialog.player ? 'Save Changes' : 'Add Player'}
                on_submit={async (values) => {
                  await api.save('players', dialog.player?.id ?? null, player_payload(values));
                  notify(dialog.player ? 'Player Updated' : 'Player Added', 'success');
                  state.reload();
                }}
                on_close={() => set_dialog(null)}
              />
            )}
            {dialog?.kind === 'match' && (
              <FormModal
                title={dialog.match ? 'Edit Match' : 'Add Match'}
                fields={match_fields(teams)}
                initial={match_initial(dialog.match, team.id, teams)}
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
