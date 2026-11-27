import { Link } from 'react-router-dom';
import { format_percent } from '../lib/format';
import type { StandingRow } from '../lib/types';

export function StandingsTable({ rows }: { rows: StandingRow[] }) {
  return (
    <div className="table_wrap">
      <table className="data_table standings_table">
        <thead>
          <tr>
            <th scope="col" className="cell_center">
              #
            </th>
            <th scope="col">Team</th>
            <th scope="col" className="cell_center">
              P
            </th>
            <th scope="col" className="cell_center">
              W
            </th>
            <th scope="col" className="cell_center">
              D
            </th>
            <th scope="col" className="cell_center">
              L
            </th>
            <th scope="col" className="cell_center">
              PF
            </th>
            <th scope="col" className="cell_center">
              PA
            </th>
            <th scope="col" className="cell_center">
              Win %
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.team_id}>
              <td className="cell_center">{index + 1}</td>
              <td className="cell_truncate" title={row.name}>
                <Link to={`/teams/${row.team_id}`}>{row.name}</Link>
              </td>
              <td className="cell_center">{row.played}</td>
              <td className="cell_center">{row.won}</td>
              <td className="cell_center">{row.drawn}</td>
              <td className="cell_center">{row.lost}</td>
              <td className="cell_center">{row.scored}</td>
              <td className="cell_center">{row.conceded}</td>
              <td className="cell_center">{row.played === 0 ? '—' : format_percent(row.win_pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
