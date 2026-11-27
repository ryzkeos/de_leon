import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '../components/async_view';
import { FormModal } from '../components/form_modal';
import { EditIcon, TrashIcon } from '../components/icons';
import { Marquee } from '../components/marquee';
import { PageHead } from '../components/page_head';
import { PlayerRow } from '../components/player_row';
import { DetailSkeleton } from '../components/skeleton';
import { StackTrail } from '../components/stack_trail';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_async } from '../hooks/use_async';
import { use_delete } from '../hooks/use_delete';
import { use_document_title } from '../hooks/use_document_title';
import { api } from '../lib/api';
import { player_fields, player_initial, player_payload } from '../lib/forms';
import { format_age, format_date, show } from '../lib/format';
import { format_text } from '../lib/text_case';

function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="info_item">
      <dt>{label}</dt>
      <dd>
        <Marquee>{children}</Marquee>
      </dd>
    </div>
  );
}

export function PlayerPage() {
  const { player_id = '' } = useParams();
  const navigate = useNavigate();
  const { is_admin } = use_auth();
  const { notify } = use_ui();
  const state = use_async(() => api.get_player(player_id), [player_id]);
  const [is_editing, set_is_editing] = useState(false);
  const go_to_team = () => navigate(state.data ? `/teams/${state.data.team.id}` : '/browse');
  const { request_delete, is_busy } = use_delete(go_to_team);
  use_document_title(state.data?.player.name ?? null);

  return (
    <AsyncView state={state} skeleton={<DetailSkeleton />}>
      {({ player, team, sport, teams, teammates }) => {
        const actions = is_admin ? (
          <>
            <button type="button" className="button" onClick={() => set_is_editing(true)} disabled={is_busy}>
              <EditIcon />
              Edit Info
            </button>
            <button
              type="button"
              className="button button_danger"
              disabled={is_busy}
              onClick={() =>
                request_delete({
                  resource: 'players',
                  id: player.id,
                  title: 'Delete Player',
                  message: `Delete "${player.name}"? This cannot be undone.`,
                  success: 'Player Deleted',
                })
              }
            >
              <TrashIcon />
              Delete
            </button>
          </>
        ) : undefined;

        return (
          <>
            <StackTrail
              levels={[
                { label: 'Sports', to: '/browse' },
                { label: sport.name, to: `/sports/${sport.id}` },
                { label: team.name, to: `/teams/${team.id}` },
                { label: player.name },
              ]}
            />
            <PageHead title={player.name} subtitle={`${player.position || 'Player'} · ${team.name}`} image_url={player.image_url} actions={actions} />

            <section className="section" aria-labelledby="info_heading">
              <h2 id="info_heading" className="section_title">
                Information
              </h2>
              <dl className="info_grid">
                <InfoItem label="Team">
                  <Link to={`/teams/${team.id}`}>{team.name}</Link>
                </InfoItem>
                <InfoItem label="Sport">
                  <Link to={`/sports/${sport.id}`}>{sport.name}</Link>
                </InfoItem>
                <InfoItem label="Position">{show(player.position)}</InfoItem>
                <InfoItem label="Jersey Number">{show(player.jersey_number)}</InfoItem>
                <InfoItem label="Birth Date">{player.birth_date ? format_date(player.birth_date) : '—'}</InfoItem>
                <InfoItem label="Age">{player.birth_date ? format_age(player.birth_date) : '—'}</InfoItem>
                <InfoItem label="Nationality">{show(player.nationality)}</InfoItem>
                <InfoItem label="Height">{player.height_cm ? `${player.height_cm} cm` : '—'}</InfoItem>
                <InfoItem label="Weight">{player.weight_kg ? `${player.weight_kg} kg` : '—'}</InfoItem>
              </dl>
              {player.description && (
                <div className="text_block">
                  <p>{format_text(player.description)}</p>
                </div>
              )}
            </section>

            {teammates.length > 0 && (
              <section className="section" aria-labelledby="teammates_heading">
                <h2 id="teammates_heading" className="section_title">
                  Teammates
                </h2>
                <ul className="player_list">
                  {teammates.map((mate) => (
                    <PlayerRow key={mate.id} player={mate} />
                  ))}
                </ul>
              </section>
            )}

            {is_editing && (
              <FormModal
                title="Edit Player"
                fields={player_fields(teams)}
                initial={player_initial(player, team.id)}
                submit_label="Save Changes"
                on_submit={async (values) => {
                  await api.save('players', player.id, player_payload(values));
                  notify('Player Updated', 'success');
                  state.reload();
                }}
                on_close={() => set_is_editing(false)}
              />
            )}
          </>
        );
      }}
    </AsyncView>
  );
}
