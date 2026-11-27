import { Link } from 'react-router-dom';
import type { Player } from '../lib/types';
import { EditIcon, TrashIcon } from './icons';
import { Avatar } from './avatar';

interface PlayerRowProps {
  player: Player;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function PlayerRow({ player, is_busy = false, on_edit, on_delete }: PlayerRowProps) {
  return (
    <li className="player_row">
      <span className="player_number">{player.jersey_number ?? '·'}</span>
      <Avatar name={player.name} url={player.image_url} size="md" />
      <div className="player_main">
        <Link to={`/players/${player.id}`} className="player_title" title={player.name}>
          {player.name}
        </Link>
        <p className="player_sub" title={player.position}>
          {player.position || 'Position Not Set'}
        </p>
      </div>
      <div className="player_side">
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${player.name}`}>
            <EditIcon />
          </button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${player.name}`}>
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}
