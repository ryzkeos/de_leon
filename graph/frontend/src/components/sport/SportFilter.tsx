import { SportType } from '../../types';
import { FiGlobe } from 'react-icons/fi';

interface SportFilterProps {
  sports: { type: SportType; label: string; icon: React.ReactNode }[];
  selectedSport: SportType | 'all';
  onSelect: (sport: SportType | 'all') => void;
}

export function SportFilter({ sports, selectedSport, onSelect }: SportFilterProps) {
  return (
    <div className="sport-filter" role="group" aria-label="Filter by sport">
      <button
        className={`sport-chip ${selectedSport === 'all' ? 'active' : ''}`}
        onClick={() => onSelect('all')}
        aria-pressed={selectedSport === 'all'}
      >
        <span className="sport-chip-icon" aria-hidden="true"><FiGlobe size={20} /></span>
        <span>All Sports</span>
      </button>
      <div className="sport-chips-scroll" role="list">
        {sports.map(sport => (
          <button
            key={sport.type}
            className={`sport-chip ${selectedSport === sport.type ? 'active' : ''}`}
            onClick={() => onSelect(sport.type)}
            aria-pressed={selectedSport === sport.type}
            role="listitem"
          >
            <span className="sport-chip-icon" aria-hidden="true">{sport.icon}</span>
            <span>{sport.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}