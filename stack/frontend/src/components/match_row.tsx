import { Link } from 'react-router-dom';
import { format_day } from '../lib/format';
import type { Match } from '../lib/types';
import { EditIcon, TrashIcon } from './icons';

interface MatchRowProps {
  match: Match;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function MatchRow({ match, is_busy = false, on_edit, on_delete }: MatchRowProps) {
  const is_final = match.status === 'final';
  const label = `${match.home_team_name} versus ${match.away_team_name}`;
  return (
    <li className="match_row">
      <div className="match_date">
        <span>{format_day(match.played_on)}</span>
        <span className={is_final ? 'badge badge_small' : 'badge badge_small badge_muted'}>{is_final ? 'Final' : 'Scheduled'}</span>
      </div>
      <div className="match_teams" role="group" aria-label={label}>
        <Link to={`/teams/${match.home_team_id}`} className="match_team match_team_home" title={match.home_team_name}>
          {match.home_team_name}
        </Link>
        <span className="match_score">{is_final ? `${match.home_score} - ${match.away_score}` : 'vs'}</span>
        <Link to={`/teams/${match.away_team_id}`} className="match_team match_team_away" title={match.away_team_name}>
          {match.away_team_name}
        </Link>
      </div>
      <div className="match_side">
        <span className="match_venue" title={match.venue}>
          {match.venue}
        </span>
        {on_edit && (
          <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${label}`}>
            <EditIcon />
          </button>
        )}
        {on_delete && (
          <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${label}`}>
            <TrashIcon />
          </button>
        )}
      </div>
    </li>
  );
}
